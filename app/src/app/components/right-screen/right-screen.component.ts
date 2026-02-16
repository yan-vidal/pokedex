import { Component, input, output, signal, ChangeDetectionStrategy, ViewChild, ElementRef, afterRender, inject, effect, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IPokemon, IPokemonDetails } from '@shared/interfaces/pokemon.interface';
import { ISfxService } from '../../services/sfx.service.interface';
import { VirtualKeyboardComponent } from '../virtual-keyboard/virtual-keyboard.component';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { IThemeService } from '../../services/theme.service.interface';

@Component({
  selector: 'app-right-screen',
  standalone: true,
  imports: [CommonModule, VirtualKeyboardComponent],
  templateUrl: './right-screen.component.html',
  styleUrl: './right-screen.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RightScreenComponent {
  public readonly sfx = inject(ISfxService);
  public readonly themeService = inject(IThemeService);
  @ViewChild('scrollContainer') scrollContainer!: ElementRef<HTMLDivElement>;

  protected readonly Math = Math;

  pokemons = input<IPokemon[]>([]);
  selectedPokemon = input<IPokemonDetails | null>(null);
  isOpen = input<boolean>(false);
  isLoading = input<boolean>(false);

  onSelect = output<string>();
  onNext = output<void>();
  onPrev = output<void>();
  onSearch = output<string>();

  searchQuery = signal('');
  isSearchMode = signal(false);
  isTransitioning = signal(false);
  isSelectingPokemon = signal(false);
  
  private searchSubject = new Subject<string>();
  private lastCount = 0;

  @HostListener('window:keydown', ['$event'])
  handlePhysicalKeyboard(event: KeyboardEvent) {
    if (!this.isSearchMode() || this.isTransitioning()) return;

    const key = event.key;

    if (key === 'Backspace') {
      this.handleKeyboardInput('DEL');
      event.preventDefault();
    } else if (key.length === 1 && /[a-zA-Z0-9]/.test(key)) {
      this.handleKeyboardInput(key.toUpperCase());
      event.preventDefault();
    } else if (key === 'Escape') {
      this.exitSearchMode();
      event.preventDefault();
    }
  }

  constructor() {
    this.searchSubject.pipe(
      debounceTime(400),
      distinctUntilChanged()
    ).subscribe(query => {
      this.onSearch.emit(query.toLowerCase());
    });

    afterRender(() => {
      const currentCount = this.pokemons().length;
      if (currentCount > this.lastCount && !this.isLoading()) {
        this.lastCount = currentCount;
        this.scrollToBottom();
      }
      if (currentCount < this.lastCount) {
        this.lastCount = currentCount;
      }
    });

    effect(() => {
      const selected = this.selectedPokemon();
      if (selected?.id) {
        if (this.isSearchMode()) {
          this.exitSearchMode();
        }
        this.isSelectingPokemon.set(false);
      }
    }, { allowSignalWrites: true });
  }

  handlePokemonSelect(name: string) {
    this.sfx.play('click');
    if (this.selectedPokemon()?.name !== name) {
      this.isSelectingPokemon.set(true);
    }
    this.onSelect.emit(name);
  }

  enterSearchMode() {
    if (this.isSearchMode() || this.isTransitioning()) return;
    
    this.onSelect.emit('');
    
    this.sfx.play('crt');
    this.isTransitioning.set(true);

    setTimeout(() => {
      this.isSearchMode.set(true);
      this.isTransitioning.set(false);
    }, 300);
  }

  exitSearchMode() {
    if (!this.isSearchMode() || this.isTransitioning()) return;
    
    this.sfx.play('crt');
    this.isTransitioning.set(true);

    setTimeout(() => {
      this.isSearchMode.set(false);
      this.isTransitioning.set(false);
    }, 300);
  }

  handleKeyboardInput(key: string) {
    if (key === 'DEL') {
      this.searchQuery.update(q => q.slice(0, -1));
    } else {
      if (this.searchQuery().length < 15) {
        this.searchQuery.update(q => q + key);
      }
    }
    this.searchSubject.next(this.searchQuery());
  }

  private scrollToBottom() {
    if (this.scrollContainer) {
      const container = this.scrollContainer.nativeElement;
      container.scrollTo({
        top: container.scrollHeight,
        behavior: 'smooth'
      });
    }
  }

  getPokemonId(url: string): string {
    const parts = url.split('/');
    return parts[parts.length - 2];
  }

  getPokemonImageUrl(url: string): string {
    const id = this.getPokemonId(url);
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
  }
}
