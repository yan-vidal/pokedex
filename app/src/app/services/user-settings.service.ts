import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { IUserSettings, PartialUserSettings } from '@shared';
import { environment } from '../../environments/environment';
import { IUserSettingsService } from './user-settings.service.interface';

@Injectable({
  providedIn: 'root'
})
export class UserSettingsService extends IUserSettingsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  override allSettings = signal<IUserSettings | null>(null);

  constructor() {
    super();
  }

  override getSettings(): Observable<IUserSettings> {
    return this.http.get<IUserSettings>(`${this.apiUrl}/settings`).pipe(
      tap(settings => this.allSettings.set(settings))
    );
  }

  override updateSettings(settings: PartialUserSettings): Observable<IUserSettings> {
    return this.http.patch<IUserSettings>(`${this.apiUrl}/settings`, settings).pipe(
      tap(updated => this.allSettings.set(updated))
    );
  }
}
