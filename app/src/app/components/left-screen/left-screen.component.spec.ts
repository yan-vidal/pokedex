import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LeftScreenComponent } from './left-screen.component';
import { IPokemonDetails } from '@shared/interfaces/pokemon.interface';
import { ISfxService } from '../../services/sfx.service.interface';
import { ICryAudioService } from '../../services/cry-audio.service.interface';
import { IThemeService, PokedexTheme, ScreenMode } from '../../services/theme.service.interface';
import { IPokedexInteractionService, PokedexSide } from '../../services/pokedex-interaction.service.interface';
import { signal } from '@angular/core';
import { Subject } from 'rxjs';

describe('LeftScreenComponent', () => {
  let component: LeftScreenComponent;
  let fixture: ComponentFixture<LeftScreenComponent>;

  beforeEach(async () => {
    const mockSfx: Partial<ISfxService> = { play: jasmine.createSpy('play') };
    const mockCry: Partial<ICryAudioService> = { 
      play: jasmine.createSpy('play'),
      isPlaying: signal(false),
      isVibrating: signal(false)
    };
    const mockTheme: Partial<IThemeService> = {
      currentTheme: signal('red' as PokedexTheme),
      screenMode: signal('dark' as ScreenMode),
      crtEnabled: signal(true),
      setTheme: jasmine.createSpy('setTheme'),
      toggleScreenMode: jasmine.createSpy('toggleScreenMode'),
      toggleCrt: jasmine.createSpy('toggleCrt')
    };
    const mockInteraction: Partial<IPokedexInteractionService> = { shellDoubleClick$: new Subject<PokedexSide>() };

    await TestBed.configureTestingModule({
      imports: [LeftScreenComponent],
      providers: [
        { provide: ISfxService, useValue: mockSfx },
        { provide: ICryAudioService, useValue: mockCry },
        { provide: IThemeService, useValue: mockTheme },
        { provide: IPokedexInteractionService, useValue: mockInteraction }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LeftScreenComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should show "SYSTEM READY" when no pokemon is selected and pokedex is open', () => {
    fixture.componentRef.setInput('isOpen', true);
    fixture.componentRef.setInput('pokemon', null);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('SYSTEM READY');
  });

  it('should display pokemon image and id when provided', () => {
    const mockPokemon = {
      id: 25,
      name: 'pikachu',
      sprites: {
        front_default: 'pika-url',
        other: {
          'official-artwork': { front_default: 'pika-artwork-url' }
        }
      }
    } as IPokemonDetails;

    fixture.componentRef.setInput('isOpen', true);
    fixture.componentRef.setInput('pokemon', mockPokemon);
    component.displayMode.set('2d');
    fixture.detectChanges();

    const img = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    expect(img).toBeTruthy();
    if (img) {
      expect(img.src).toContain('pika-artwork-url');
    }
    expect(fixture.nativeElement.textContent).toContain('#25');
  });

  it('should toggle display mode between 2d and 3d', () => {
    const mockPokemon = {
      id: 25,
      name: 'pikachu',
      sprites: { front_default: 'url' },
      model3d: 'model-url'
    } as IPokemonDetails;

    fixture.componentRef.setInput('isOpen', true);
    fixture.componentRef.setInput('pokemon', mockPokemon);
    fixture.componentRef.setInput('viewMode', 'artwork');
    fixture.detectChanges();

    expect(component.displayMode()).toBe('3d');
    
    const buttons = fixture.nativeElement.querySelectorAll('button');
    const toggleBtn = Array.from(buttons).find((b) => {
      const text = (b as HTMLElement).textContent || '';
      return text.includes('2D');
    }) as HTMLButtonElement;
    
    expect(toggleBtn).toBeTruthy();
    if (toggleBtn) {
      toggleBtn.dispatchEvent(new MouseEvent('mousedown'));
      fixture.detectChanges();
      expect(component.displayMode()).toBe('2d');
    }
  });
});
