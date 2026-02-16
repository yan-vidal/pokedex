import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CoverDisplayComponent } from './cover-display.component';
import { IAuthService } from '../../services/auth.service.interface';
import { ISfxService } from '../../services/sfx.service.interface';
import { IAudioSettingsService } from '../../services/audio-settings.service.interface';
import { IThemeService, PokedexTheme, ScreenMode } from '../../services/theme.service.interface';
import { of } from 'rxjs';
import { signal } from '@angular/core';
import { AuthUser, AuthResponse } from '@shared/interfaces/auth.interface';

describe('CoverDisplayComponent', () => {
  let component: CoverDisplayComponent;
  let fixture: ComponentFixture<CoverDisplayComponent>;
  let mockAuthService: Partial<IAuthService>;

  beforeEach(async () => {
    mockAuthService = {
      isLoggedIn: signal(false),
      currentUser: signal(null as AuthUser | null),
      login: jasmine.createSpy('login').and.returnValue(of({} as AuthResponse)),
      register: jasmine.createSpy('register').and.returnValue(of({})),
      logout: jasmine.createSpy('logout')
    };

    const mockSfx: Partial<ISfxService> = { play: jasmine.createSpy('play') };
    const mockAudioSettings: Partial<IAudioSettingsService> = {
      uiVolume: signal(0.5),
      criesVolume: signal(0.5),
      setUiVolume: jasmine.createSpy('setUiVolume'),
      setCriesVolume: jasmine.createSpy('setCriesVolume')
    };
    const mockTheme: Partial<IThemeService> = {
      currentTheme: signal('red' as PokedexTheme),
      screenMode: signal('dark' as ScreenMode),
      crtEnabled: signal(true),
      toggleScreenMode: jasmine.createSpy('toggleScreenMode'),
      toggleCrt: jasmine.createSpy('toggleCrt')
    };

    await TestBed.configureTestingModule({
      imports: [CoverDisplayComponent],
      providers: [
        { provide: IAuthService, useValue: mockAuthService },
        { provide: ISfxService, useValue: mockSfx },
        { provide: IAudioSettingsService, useValue: mockAudioSettings },
        { provide: IThemeService, useValue: mockTheme }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CoverDisplayComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should start with empty username', () => {
    expect(component.username()).toBe('');
  });

  it('should update password when keyboard keys are pressed and field is active', () => {
    component.activeField.set('pass');
    component.handleKeyPress('1');
    component.handleKeyPress('2');
    
    expect(component.password()).toBe('12');
  });

  it('should call authService.login when handleAction is called in login mode', () => {
    component.username.set('testuser');
    component.password.set('1234');
    component.mode.set('login');

    component.handleAction();

    expect(mockAuthService.login).toHaveBeenCalledWith('testuser', '1234');
  });

  it('should delete last character when DEL is pressed', () => {
    component.password.set('123');
    component.activeField.set('pass');
    
    component.handleKeyPress('DEL');
    
    expect(component.password()).toBe('12');
  });
});
