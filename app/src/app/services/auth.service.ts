import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AuthUser, AuthResponse } from '@shared/interfaces/auth.interface';
import { IUserSettings, PartialUserSettings } from '@shared';
import { environment } from '../../environments/environment';
import { IAuthService } from './auth.service.interface';
import { IUserSettingsService } from './user-settings.service.interface';
import { IAudioSettingsService } from './audio-settings.service.interface';
import { IThemeService } from './theme.service.interface';
import { IPokedexWebSocketService } from './pokedex-websocket.service.interface';

@Injectable({
  providedIn: 'root'
})
export class AuthService extends IAuthService {
  private readonly http = inject(HttpClient);
  private readonly settingsService = inject(IUserSettingsService);
  private readonly audioSettings = inject(IAudioSettingsService);
  private readonly themeService = inject(IThemeService);
  private readonly wsService = inject(IPokedexWebSocketService);
  private readonly apiUrl = environment.apiUrl;

  override currentUser = signal<AuthUser | null>(null);
  override isLoggedIn = signal(false);

  constructor() {
    super();
    this.checkToken();
  }

  /**
   * Initial boot check: validate token and sync settings from server
   */
  private checkToken() {
    const token = localStorage.getItem('pokedex_token');
    const user = localStorage.getItem('pokedex_user');
    if (token && user) {
      try {
        this.currentUser.set(JSON.parse(user));
        this.isLoggedIn.set(true);
        // Sync settings from server on boot
        this.syncSettings();
      } catch (e) {
        this.logout();
      }
    }
  }

  /**
   * Fetches settings from API and applies them to local services
   */
  private syncSettings() {
    this.settingsService.getSettings().subscribe({
      next: (settings) => {
        this.settingsService.allSettings.set(settings);
        this.applyAllSettings(settings);
      },
      error: (err) => console.error('Failed to sync settings on boot:', err)
    });
  }

  private applyAllSettings(settings: IUserSettings) {
    this.audioSettings.applySettings(settings.audio);
    this.themeService.applySettings(settings.image);
    // Profile and IA settings can be used directly in components via signals
  }

  override login(name: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/login`, { name, password }).pipe(
      tap(res => this.saveSession(res)),
      // After saving session, fetch and apply settings
      tap(() => this.syncSettings()),
      // Reconnect WebSocket with the new token
      tap(() => this.wsService.connect())
    );
  }

  override register(name: string, password: string): Observable<any> {
    // Collect current local settings to send during registration
    const initialSettings: PartialUserSettings = {
      audio: {
        uiVolume: this.audioSettings.uiVolume(),
        criesVolume: this.audioSettings.criesVolume()
      },
      image: {
        crtEnabled: this.themeService.crtEnabled(),
        screenMode: this.themeService.screenMode(),
        pokedexTheme: this.themeService.currentTheme()
      },
      ia: {
        selectedMode: 'audio',
        selectedProvider: 'local'
      },
      profile: {
        email: '',
        avatarUrl: ''
      }
    };

    return this.http.post(`${this.apiUrl}/users`, { 
      name, 
      password, 
      settings: initialSettings 
    });
  }

  private saveSession(res: AuthResponse) {
    localStorage.setItem('pokedex_token', res.token);
    localStorage.setItem('pokedex_user', JSON.stringify(res.payload));
    this.currentUser.set(res.payload);
    this.isLoggedIn.set(true);
  }

  override logout() {
    localStorage.removeItem('pokedex_token');
    localStorage.removeItem('pokedex_user');
    this.currentUser.set(null);
    this.isLoggedIn.set(false);
    
    // Reset AI and Profile settings to guest defaults, preserve Audio and Image
    const currentSettings = this.settingsService.allSettings();
    this.settingsService.allSettings.set({
      audio: currentSettings?.audio || { uiVolume: 0.5, criesVolume: 0.5 },
      image: currentSettings?.image || { crtEnabled: true, screenMode: 'dark', pokedexTheme: 'red' },
      ia: { selectedMode: 'text', selectedProvider: 'local' },
      profile: { email: '', avatarUrl: '' }
    });

    this.wsService.disconnect();
  }

  override getToken(): string | null {
    return localStorage.getItem('pokedex_token');
  }
}
