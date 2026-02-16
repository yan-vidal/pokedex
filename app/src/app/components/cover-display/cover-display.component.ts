import { Component, signal, inject, ChangeDetectionStrategy, OnInit, input, effect, untracked, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IAuthService } from '../../services/auth.service.interface';
import { ISfxService } from '../../services/sfx.service.interface';
import { IAudioSettingsService } from '../../services/audio-settings.service.interface';
import { IThemeService } from '../../services/theme.service.interface';

@Component({
  selector: 'app-cover-display',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cover-display.component.html',
  styleUrl: './cover-display.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CoverDisplayComponent implements OnInit {
  private readonly authService = inject(IAuthService);
  public readonly sfx = inject(ISfxService);
  public readonly audioSettings = inject(IAudioSettingsService);
  public readonly themeService = inject(IThemeService);
  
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
  activeTab = signal<'profile' | 'audio' | 'image'>('profile');
  currentTime = signal<string>('');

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
    effect(() => {
      if (this.accessDeniedTrigger() > 0) {
        untracked(() => this.showLoginRequiredError());
      }
    });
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
    this.statusMessage.set('IDENTITY VERIFICATION');
    this.errorMessage.set(null);
    this.mode.set('login');
  }

  cancelRegister() {
    this.sfx.play('pop');
    this.mode.set('login');
    this.statusMessage.set('IDENTITY VERIFICATION');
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
