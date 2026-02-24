import { Component, signal, inject, ChangeDetectionStrategy, OnInit, input, effect, untracked, HostListener, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IAuthService } from '../../services/auth.service.interface';
import { ISfxService } from '../../services/sfx.service.interface';
import { IAudioSettingsService } from '../../services/audio-settings.service.interface';
import { IThemeService } from '../../services/theme.service.interface';
import { IUserSecretService } from '../../services/user-secret.service.interface';
import { IUserSettingsService } from '../../services/user-settings.service.interface';
import { IPokedexInteractionService } from '../../services/pokedex-interaction.service.interface';
import { VirtualKeyboardComponent } from '../virtual-keyboard/virtual-keyboard.component';
import { AISecretProvider } from '@shared';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-cover-display',
  standalone: true,
  imports: [CommonModule, VirtualKeyboardComponent],
  templateUrl: './cover-display.component.html',
  styleUrl: './cover-display.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CoverDisplayComponent implements OnInit {
  private readonly authService = inject(IAuthService);
  private readonly secretService = inject(IUserSecretService);
  private readonly settingsService = inject(IUserSettingsService);
  private readonly destroyRef = inject(DestroyRef);
  public readonly sfx = inject(ISfxService);
  public readonly audioSettings = inject(IAudioSettingsService);
  public readonly themeService = inject(IThemeService);
  public readonly interactionService = inject(IPokedexInteractionService);
  
  accessDeniedTrigger = input<number>(0);

  isLoggedIn = this.authService.isLoggedIn;
  username = signal('');
  password = signal('');
  activeField = signal<'user' | 'pass'>('user');
  
  mode = signal<'login' | 'register'>('login');
  errorMessage = signal<string | null>(null);
  statusMessage = signal<string>('LOGIN / REGISTER');
  isLoading = signal(false);
  isShaking = signal<'user' | 'pass' | null>(null);
  isNoticeShaking = signal(false);
  showPassword = signal(false);
  activeTab = signal<'profile' | 'audio' | 'ia' | 'image'>('profile');
  currentTime = signal<string>('');

  // IA Voice management signals
  selectedAiMode = signal<'audio' | 'live' | 'text'>('audio');
  selectedAiProvider = signal<AISecretProvider>('local');
  configuredProviders = signal<AISecretProvider[]>([]);
  isIaInputShaking = signal(false);

  // Profile management signals
  email = signal('');
  avatarUrl = signal('');
  lastSavedEmail = signal('');
  isEmailKeyboardVisible = signal(false);
  emailErrorMessage = signal<string | null>(null);
  showSuccessMessage = signal(false);
  public emailSubject = new Subject<string>();

  private readonly emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

  keyboardKeys = ['A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z', '0','1','2','3','4','5','6','7','8','9'];

  @HostListener('window:keydown', ['$event'])
  handlePhysicalKeyboard(event: KeyboardEvent) {
    if (this.isLoggedIn()) return;

    const key = event.key;

    if (key === 'Backspace') {
      this.handleKeyPress('DEL');
      event.preventDefault();
    } else if (key === 'Tab') {
      this.toggleField();
      event.preventDefault();
    } else if (key === 'Enter') {
      this.handleAction();
      event.preventDefault();
    } else if (key.length === 1 && /[a-zA-Z0-9]/.test(key)) {
      this.handleKeyPress(key.toUpperCase());
      event.preventDefault();
    }
  }

  constructor() {
    this.emailSubject.pipe(
      debounceTime(1500),
      distinctUntilChanged(),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(email => {
      this.emailErrorMessage.set(null);
      
      // do not allow empty email if there was a previously saved email
      if (email === '' && this.lastSavedEmail()) {
        this.emailErrorMessage.set('EMAIL CANNOT BE EMPTY');
        this.sfx.play('incorrect');
        return;
      }

      if (email && !this.validateEmail(email)) {
        this.emailErrorMessage.set('INVALID EMAIL FORMAT');
        this.sfx.play('incorrect');
        return;
      }

      this.settingsService.updateSettings({
        profile: { email, avatarUrl: this.avatarUrl() }
      }).subscribe({
        next: () => {
          this.lastSavedEmail.set(email);
          this.emailErrorMessage.set(null);
          this.showSuccessMessage.set(true);
          this.sfx.play('correct');
          setTimeout(() => this.showSuccessMessage.set(false), 3000);
        },
        error: (err) => {
          const msg = err.error?.message || 'SYNC ERROR';
          this.emailErrorMessage.set(msg.toUpperCase());
          this.sfx.play('incorrect');
        }
      });
    });

    effect(() => {
      if (this.accessDeniedTrigger() > 0) {
        untracked(() => this.showLoginRequiredError());
      }
    });

    effect(() => {
      // Auto-load secrets when entering the IA tab
      if (this.isLoggedIn() && this.activeTab() === 'ia') {
        untracked(() => this.loadConfiguredProviders());
      }
    });

    // Watch global settings signal and apply to local state
    effect(() => {
      const settings = this.settingsService.allSettings();
      if (settings) {
        untracked(() => {
          this.email.set(settings.profile.email);
          this.lastSavedEmail.set(settings.profile.email);
          this.avatarUrl.set(settings.profile.avatarUrl);
          this.selectedAiMode.set(settings.ia.selectedMode);
          this.selectedAiProvider.set(settings.ia.selectedProvider as AISecretProvider);
        });
      }
    });

    // Auto-save IA settings (Only if actually changed from global state)
    effect(() => {
      const mode = this.selectedAiMode();
      const provider = this.selectedAiProvider();
      const settings = this.settingsService.allSettings();
      const token = localStorage.getItem('pokedex_token');

      if (token && settings) {
        // Only save if the values are different from what we have in the global state
        const hasChanged = mode !== settings.ia.selectedMode || provider !== settings.ia.selectedProvider;
        
        if (hasChanged) {
          untracked(() => {
            this.settingsService.updateSettings({
              ia: { selectedMode: mode, selectedProvider: provider }
            }).subscribe({
              error: (err) => console.warn('Failed to auto-save IA settings:', err)
            });
          });
        }
      }
    });

    // Removed the Profile auto-save effect to prevent initialization races.
    // Profile is now saved via emailSubject (for emails) and pasteAvatar (for images).
  }

  ngOnInit() {
    this.updateTime();
    setInterval(() => this.updateTime(), 60000);

    if (this.isLoggedIn()) {
      const user = this.authService.currentUser();
      if (user) {
        this.username.set(user.name);
        this.password.set('******');
        this.statusMessage.set('ACCESS GRANTED');
      }
    }
  }

  private loadConfiguredProviders() {
    this.secretService.listSecrets().subscribe({
      next: (res) => this.configuredProviders.set(res.configuredProviders),
      error: () => this.configuredProviders.set([])
    });
  }

  isProviderConfigured(provider: AISecretProvider): boolean {
    return this.configuredProviders().includes(provider);
  }

  private triggerIaShake() {
    this.isIaInputShaking.set(true);
    setTimeout(() => this.isIaInputShaking.set(false), 400);
  }

  async pasteSecret() {
    try {
      this.sfx.play('pop');
      const text = await navigator.clipboard.readText();
      if (!text) return;

      const provider = this.selectedAiProvider();
      this.secretService.saveSecret(provider, text).subscribe({
        next: () => {
          this.sfx.play('correct');
          this.loadConfiguredProviders();
        },
        error: () => {
          this.sfx.play('incorrect');
          this.triggerNoticeShake();
          this.triggerIaShake();
        }
      });
    } catch (err) {
      console.error('Failed to read clipboard:', err);
      this.sfx.play('incorrect');
      this.triggerIaShake();
    }
  }

  deleteSecret() {
    this.sfx.play('pop');
    const provider = this.selectedAiProvider();
    this.secretService.deleteSecret(provider).subscribe({
      next: () => {
        this.sfx.play('correct');
        this.loadConfiguredProviders();
      },
      error: () => {
        this.sfx.play('incorrect');
        this.triggerNoticeShake();
        this.triggerIaShake();
      }
    });
  }

  selectAiMode(mode: 'audio' | 'live' | 'text') {
    this.sfx.play('pop');
    this.selectedAiMode.set(mode);
    // Auto-adjust provider if not supported in the new mode
    if (mode === 'live') {
      this.selectedAiProvider.set('gemini');
    }
  }

  selectAiProvider(provider: AISecretProvider) {
    this.sfx.play('pop');
    this.selectedAiProvider.set(provider);
  }

  async pasteAvatar() {
    try {
      this.sfx.play('pop');
      const text = await navigator.clipboard.readText();
      if (text && (text.startsWith('http') || text.startsWith('data:image'))) {
        this.avatarUrl.set(text);
        this.sfx.play('correct');
        
        // Save immediately
        this.settingsService.updateSettings({
          profile: { email: this.email(), avatarUrl: text }
        }).subscribe();
      } else {
        this.sfx.play('incorrect');
        this.triggerNoticeShake();
      }
    } catch (err) {
      console.error('Failed to paste avatar:', err);
      this.sfx.play('incorrect');
    }
  }

  async pasteEmail() {
    try {
      this.sfx.play('pop');
      const text = await navigator.clipboard.readText();
      if (text) {
        this.email.set(text.trim().toLowerCase());
        this.emailSubject.next(this.email());
        this.sfx.play('correct');
      }
    } catch (err) {
      console.error('Failed to paste email:', err);
      this.sfx.play('incorrect');
    }
  }

  handleSharedKeyPress(key: string) {
    if (this.isLoggedIn()) {
      if (this.activeTab() === 'profile') {
        this.handleEmailKeyPress(key);
      }
    } else {
      this.handleKeyPress(key);
    }
  }

  handleEmailKeyPress(key: string) {
    if (key === 'DEL') {
      this.email.update(v => v.slice(0, -1));
    } else if (this.email().length < 30) {
      this.email.update(v => v + key.toLowerCase());
    }
    this.emailSubject.next(this.email());
  }

  resetEmail() {
    this.sfx.play('pop');
    const last = this.lastSavedEmail();
    this.email.set(last);
    this.emailSubject.next(last);
    this.emailErrorMessage.set(null);
  }

  private validateEmail(email: string): boolean {
    return this.emailRegex.test(email);
  }

  private updateTime() {
    const now = new Date();
    this.currentTime.set(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }));
  }

  handleKeyPress(key: string) {
    if (this.mode() === 'register') {
      this.sfx.play('incorrect');
      this.triggerNoticeShake();
      return;
    }

    this.errorMessage.set(null);
    
    if (key === 'DEL') {
      this.sfx.play('keyboard');
      if (this.activeField() === 'user') this.username.update(v => v.slice(0, -1));
      else this.password.update(v => v.slice(0, -1));
      return;
    }

    const currentField = this.activeField();
    const currentValue = currentField === 'user' ? this.username() : this.password();

    if (currentValue.length >= 11) {
      this.triggerShake(currentField);
      this.sfx.play('incorrect');
      return;
    }

    this.sfx.play('keyboard');
    if (currentField === 'user') {
      this.username.update(v => v + key);
    } else {
      this.password.update(v => v + key);
    }
  }

  private triggerShake(field: 'user' | 'pass') {
    this.isShaking.set(field);
    setTimeout(() => this.isShaking.set(null), 400);
  }

  private triggerNoticeShake() {
    this.isNoticeShaking.set(true);
    setTimeout(() => this.isNoticeShaking.set(false), 400);
  }

  toggleField() {
    this.sfx.play('pop');
    this.activeField.update(f => f === 'user' ? 'pass' : 'user');
  }

  handleAction() {
    this.sfx.play('pop');
    
    const user = this.username();
    const pass = this.password();

    if (!user || !pass) {
      this.showRequiredFieldsError();
      return;
    }

    if (user.length < 3) {
      this.activeField.set('user');
      this.errorMessage.set('USER MIN 3 CHARS');
      this.sfx.play('incorrect');
      this.triggerShake('user');
      return;
    }

    if (pass.length < 4) {
      this.activeField.set('pass');
      this.errorMessage.set('PASS MIN 4 CHARS');
      this.sfx.play('incorrect');
      this.triggerShake('pass');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    if (this.mode() === 'login') {
      this.authService.login(user, pass).subscribe({
        next: () => {
          this.statusMessage.set('ACCESS GRANTED');
          this.sfx.play('correct');
          this.isLoading.set(false);
        },
        error: (err) => {
          this.isLoading.set(false);
          this.sfx.play('incorrect');
          if (err.status === 401) {
            this.errorMessage.set('INVALID CODE');
          } else if (err.status === 404) {
             this.mode.set('register');
             this.statusMessage.set('ID NOT FOUND. REGISTER?');
          } else {
            this.errorMessage.set('SYSTEM ERROR');
          }
        }
      });
    } else {
      this.authService.register(user, pass).subscribe({
        next: () => {
          this.mode.set('login');
          this.handleAction();
        },
        error: () => {
          this.isLoading.set(false);
          this.sfx.play('incorrect');
          this.errorMessage.set('REGISTRATION FAILED');
        }
      });
    }
  }

  private showRequiredFieldsError() {
    this.activeField.set('user');
    this.errorMessage.set('FIELDS REQUIRED');
    this.sfx.play('incorrect');
  }

  private showLoginRequiredError() {
    this.activeField.set('user');
    this.errorMessage.set('LOGIN REQUIRED');
    this.sfx.play('incorrect');
  }

  logout() {
    this.sfx.play('pop');
    this.authService.logout();
    this.username.set('');
    this.password.set('');
    this.activeField.set('user');
    this.isEmailKeyboardVisible.set(false);
    this.selectedAiProvider.set('local');
    this.statusMessage.set('LOGIN / REGISTER');
    this.errorMessage.set(null);
    this.mode.set('login');
  }

  cancelRegister() {
    this.sfx.play('pop');
    this.mode.set('login');
    this.statusMessage.set('LOGIN / REGISTER');
    this.errorMessage.set(null);
  }

  onUiVolumeChange(event: Event) {
    const target = event.target as HTMLInputElement;
    const vol = parseFloat(target.value);
    this.audioSettings.setUiVolume(vol);
    this.playVolumePreview(vol);
  }

  onCriesVolumeChange(event: Event) {
    const target = event.target as HTMLInputElement;
    const vol = parseFloat(target.value);
    this.audioSettings.setCriesVolume(vol);
    // Boost feedback for Cries to match their higher perceived volume
    this.playVolumePreview(vol * 2);
  }

  onSliderPointerDown(event: PointerEvent) {
    const target = event.currentTarget as HTMLElement;
    target.setPointerCapture(event.pointerId);
    event.stopPropagation();
  }

  onSliderPointerUp(event: PointerEvent) {
    const target = event.currentTarget as HTMLElement;
    target.releasePointerCapture(event.pointerId);
    event.stopPropagation();
  }

  private previewTimeout: any;
  private playVolumePreview(vol: number) {
    if (this.previewTimeout) return;
    
    this.sfx.play('pop', vol);
    this.previewTimeout = setTimeout(() => {
      this.previewTimeout = null;
    }, 100);
  }
}
