import { Component, signal, OnInit, ChangeDetectionStrategy, effect, untracked, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IPokemonService } from '../../services/pokemon.service.interface';
import { LeftScreenComponent } from '../left-screen/left-screen.component';
import { RightScreenComponent } from '../right-screen/right-screen.component';
import { CoverDisplayComponent } from '../cover-display/cover-display.component';
import { IPokemon, IPokemonDetails } from '@shared/interfaces/pokemon.interface';
import { IAuthService } from '../../services/auth.service.interface';
import { ISfxService } from '../../services/sfx.service.interface';
import { IPokedexInteractionService } from '../../services/pokedex-interaction.service.interface';
import { PokedexVoiceService } from '../../services/pokedex-voice.service';
import { IPokedexLiveAudioService } from '../../services/pokedex-live-audio.service.interface';

@Component({
  selector: 'app-pokedex-shell',
  standalone: true,
  imports: [CommonModule, LeftScreenComponent, RightScreenComponent, CoverDisplayComponent],
  templateUrl: './pokedex-shell.component.html',
  styleUrl: './pokedex-shell.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PokedexShellComponent implements OnInit {
  private readonly pokemonService: IPokemonService;
  private readonly authService: IAuthService;
  private readonly sfx: ISfxService;
  private readonly interactionService: IPokedexInteractionService;
  private readonly voiceService: PokedexVoiceService;
  private readonly liveAudioService: IPokedexLiveAudioService;

  isOpen = signal(false);
  zoomState = signal<'none' | 'left' | 'right'>('none');
  viewMode = signal<'artwork' | 'details'>('artwork');
  pokemons = signal<IPokemon[]>([]);
  selectedPokemon = signal<IPokemonDetails | null>(null);
  isListLoading = signal(false);
  
  offset = signal(0);
  limit = 15;

  accessDeniedTrigger = signal(0);

  constructor(
    @Inject(IPokemonService) pokemonService: IPokemonService,
    @Inject(IAuthService) authService: IAuthService,
    @Inject(ISfxService) sfx: ISfxService,
    @Inject(IPokedexInteractionService) interactionService: IPokedexInteractionService,
    @Inject(IPokedexLiveAudioService) liveAudioService: IPokedexLiveAudioService,
    voiceService: PokedexVoiceService
  ) {
    this.pokemonService = pokemonService;
    this.authService = authService;
    this.sfx = sfx;
    this.interactionService = interactionService;
    this.liveAudioService = liveAudioService;
    this.voiceService = voiceService;

    this.interactionService.shellDoubleClick$.subscribe((side) => {
      if (side === 'left') {
        this.handleLeftScreenDoubleClick();
      } else {
        this.handleRightScreenDoubleClick();
      }
    });

    effect(() => {
      if (this.authService.isLoggedIn()) {
        untracked(() => this.loadPokemons());
      } else {
        this.pokemons.set([]);
        this.selectedPokemon.set(null);
        this.isOpen.set(false);
        this.zoomState.set('none');
        untracked(() => this.viewMode.set('artwork'));
        this.voiceService.stop();
        this.liveAudioService.stop();
      }
    }, { allowSignalWrites: true });
  }

  ngOnInit(): void {}

  setZoom(state: 'none' | 'left' | 'right'): void {
    if (state === 'none') this.sfx.play('zoom-out');
    else this.sfx.play('zoom-in');
    this.zoomState.set(state);
  }

  loadPokemons(): void {
    this.isListLoading.set(true);
    this.pokemonService.getPokemons(this.limit, this.offset()).subscribe({
      next: (data) => {
        const current = this.pokemons();
        this.pokemons.set([...current, ...data.results]);
        this.isListLoading.set(false);
      },
      error: (err) => {
        console.error('Error loading pokemons', err);
        this.isListLoading.set(false);
      }
    });
  }

  selectPokemon(name: string): void {
    if (!name) {
      this.selectedPokemon.set(null);
      this.voiceService.stop();
      this.liveAudioService.stop();
      return;
    }
    this.pokemonService.getPokemonDetails(name).subscribe({
      next: (details) => {
        this.selectedPokemon.set(details);
        this.pokemonService.analyzePokemon(name, 'audio');
      },
      error: (err) => console.error('Error loading details', err)
    });
  }

  loadMore(): void {
    this.offset.update(v => v + this.limit);
    this.loadPokemons();
  }

  toggleView(): void {
    this.viewMode.update(v => v === 'artwork' ? 'details' : 'artwork');
  }

  private setOpen(open: boolean): void {
    if (this.isOpen() === open) return;
    
    this.sfx.play('whoosh');
    this.isOpen.set(open);
    this.zoomState.set('none');
  }

  toggleOpen(): void {
    if (!this.authService.isLoggedIn() && !this.isOpen()) {
      this.accessDeniedTrigger.update(v => v + 1);
      return;
    }
    this.setOpen(!this.isOpen());
  }

  handleLeftScreenDoubleClick(): void {
    if (this.zoomState() === 'left') {
      this.setZoom('none');
    } else {
      this.setZoom('left');
    }
  }

  handleRightScreenDoubleClick(): void {
    if (this.zoomState() === 'right') {
      this.setZoom('none');
    } else {
      this.setZoom('right');
    }
  }

  handleSearch(query: string): void {
    this.selectedPokemon.set(null);
    this.offset.set(0);
    
    this.isListLoading.set(true);
    this.pokemonService.getPokemons(this.limit, 0, query).subscribe({
      next: (data) => {
        this.pokemons.set(data.results);
        this.isListLoading.set(false);
      },
      error: (err) => {
        console.error('Search error', err);
        this.isListLoading.set(false);
      }
    });
  }

  private dragStartX = 0;
  private dragStartY = 0;
  private lastClickTime = 0;
  
  onMouseDown(event: MouseEvent | TouchEvent): void {
    if (event instanceof TouchEvent) {
      this.dragStartX = event.touches[0].clientX;
      this.dragStartY = event.touches[0].clientY;
    } else {
      this.dragStartX = event.clientX;
      this.dragStartY = event.clientY;
    }
  }

  onMouseUp(event: MouseEvent | TouchEvent): void {
    const currentTime = Date.now();
    const timeSinceLastClick = currentTime - this.lastClickTime;
    
    // Guard against emulated mouse events on mobile
    if (event instanceof MouseEvent && timeSinceLastClick < 50) {
      return;
    }

    const endX = 'touches' in event ? event.changedTouches[0].clientX : event.clientX;
    const endY = 'touches' in event ? event.changedTouches[0].clientY : event.clientY;
    
    const diffX = endX - this.dragStartX;
    const diffY = endY - this.dragStartY;
    
    // 1. Swipe Logic
    if (Math.abs(diffX) > 80 && Math.abs(diffX) > Math.abs(diffY) * 2) {
      // ... swipe logic
      if (!this.isOpen()) {
        if (diffX > 0) {
          if (!this.authService.isLoggedIn()) {
            this.accessDeniedTrigger.update(v => v + 1);
          } else {
            this.setOpen(true);
          }
        }
      } else {
        const currentZoom = this.zoomState();
        if (diffX < 0) { // Swipe Left (<-)
          if (currentZoom === 'left') this.setZoom('right');
          else this.setOpen(false);
        } else if (diffX > 0) { // Swipe Right (->)
          if (currentZoom === 'right') this.setZoom('left');
          else if (currentZoom === 'left') this.setZoom('none');
        }
      }
      this.lastClickTime = 0; 
      return;
    }

    // 2. Register single click tracking
    if (Math.abs(diffX) < 15 && Math.abs(diffY) < 15) {
      this.lastClickTime = currentTime;
    } else {
      this.lastClickTime = 0;
    }
  }
}
