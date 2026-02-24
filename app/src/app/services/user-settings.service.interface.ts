import { Observable } from 'rxjs';
import { Signal, WritableSignal } from '@angular/core';
import { IUserSettings, PartialUserSettings } from '@shared';

export abstract class IUserSettingsService {
  /**
   * Global state of all user settings, synchronized with the server.
   */
  abstract allSettings: WritableSignal<IUserSettings | null>;

  /**
   * Fetches the complete settings for the current authenticated user
   */
  abstract getSettings(): Observable<IUserSettings>;

  /**
   * Partially updates user settings on the server
   */
  abstract updateSettings(settings: PartialUserSettings): Observable<IUserSettings>;
}
