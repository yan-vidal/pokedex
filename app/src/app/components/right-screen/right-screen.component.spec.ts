import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RightScreenComponent } from './right-screen.component';
import { ISfxService } from '../../services/sfx.service.interface';
import { IThemeService, PokedexTheme, ScreenMode } from '../../services/theme.service.interface';
import { IPokedexInteractionService, PokedexSide } from '../../services/pokedex-interaction.service.interface';
import { signal } from '@angular/core';
import { Subject } from 'rxjs';

describe('RightScreenComponent', () => {
  let component: RightScreenComponent;
  let fixture: ComponentFixture<RightScreenComponent>;

  beforeEach(async () => {
    const mockSfx: Partial<ISfxService> = { play: jasmine.createSpy('play') };
    const mockTheme: Partial<IThemeService> = {
      currentTheme: signal('red' as PokedexTheme),
      screenMode: signal('dark' as ScreenMode),
      crtEnabled: signal(true),
    };
    const mockInteraction: Partial<IPokedexInteractionService> = { 
      shellDoubleClick$: new Subject<PokedexSide>() 
    };

    await TestBed.configureTestingModule({
      imports: [RightScreenComponent],
      providers: [
        { provide: ISfxService, useValue: mockSfx },
        { provide: IThemeService, useValue: mockTheme },
        { provide: IPokedexInteractionService, useValue: mockInteraction }
      ]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(RightScreenComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
