import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PokedexShellComponent } from './pokedex-shell.component';
import { IPokemonService } from '../../services/pokemon.service.interface';
import { IPokedexInteractionService, PokedexSide } from '../../services/pokedex-interaction.service.interface';
import { IAuthService } from '../../services/auth.service.interface';
import { ISfxService } from '../../services/sfx.service.interface';
import { ICryAudioService } from '../../services/cry-audio.service.interface';
import { IAudioSettingsService } from '../../services/audio-settings.service.interface';
import { IThemeService, PokedexTheme, ScreenMode } from '../../services/theme.service.interface';
import { of, Subject } from 'rxjs';
import { signal } from '@angular/core';
import { AuthUser, AuthResponse } from '@shared/interfaces/auth.interface';
import { IPokemonDetails, IPokemonList } from '@shared/interfaces/pokemon.interface';

describe('PokedexShellComponent', () => {
  let component: PokedexShellComponent;
  let fixture: ComponentFixture<PokedexShellComponent>;
  
  let mockPokemonService: jasmine.SpyObj<IPokemonService>;
  let mockAuthService: Partial<IAuthService>;
  let mockInteractionService: IPokedexInteractionService;
  let mockSfxService: jasmine.SpyObj<ISfxService>;
  let mockCryService: Partial<ICryAudioService>;
  let mockAudioSettings: Partial<IAudioSettingsService>;
  let mockThemeService: Partial<IThemeService>;

  beforeEach(async () => {
    mockPokemonService = jasmine.createSpyObj('IPokemonService', ['getPokemons', 'getPokemonDetails']);
    mockPokemonService.getPokemons.and.returnValue(of({ results: [], count: 0, next: null, previous: null } as IPokemonList));
    mockPokemonService.getPokemonDetails.and.returnValue(of({} as IPokemonDetails));

    mockAuthService = {
      isLoggedIn: signal(true),
      currentUser: signal({ name: 'ASH' } as AuthUser),
      login: jasmine.createSpy('login').and.returnValue(of({} as AuthResponse)),
      logout: jasmine.createSpy('logout'),
      register: jasmine.createSpy('register').and.returnValue(of({}))
    };

    mockInteractionService = {
      shellDoubleClick$: new Subject<PokedexSide>()
    } as IPokedexInteractionService;

    mockSfxService = jasmine.createSpyObj('ISfxService', ['play']);

    mockCryService = {
      play: jasmine.createSpy('play'),
      isPlaying: signal(false),
      isVibrating: signal(false),
      barHeights: signal([20, 20, 20, 20, 20, 20, 20])
    } as Partial<ICryAudioService>;

    mockAudioSettings = {
      uiVolume: signal(0.5),
      criesVolume: signal(0.5),
    };

    mockThemeService = {
      currentTheme: signal('red' as PokedexTheme),
      screenMode: signal('dark' as ScreenMode),
      crtEnabled: signal(true),
      setTheme: jasmine.createSpy('setTheme'),
      toggleScreenMode: jasmine.createSpy('toggleScreenMode'),
      toggleCrt: jasmine.createSpy('toggleCrt')
    };

    await TestBed.configureTestingModule({
      imports: [PokedexShellComponent],
      providers: [
        { provide: IPokemonService, useValue: mockPokemonService },
        { provide: IAuthService, useValue: mockAuthService },
        { provide: IPokedexInteractionService, useValue: mockInteractionService },
        { provide: ISfxService, useValue: mockSfxService },
        { provide: ICryAudioService, useValue: mockCryService },
        { provide: IAudioSettingsService, useValue: mockAudioSettings },
        { provide: IThemeService, useValue: mockThemeService }
      ]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(PokedexShellComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
