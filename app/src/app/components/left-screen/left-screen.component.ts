import { Component, input, signal, output, ViewChild, ElementRef, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IPokemonDetails } from '@shared/interfaces/pokemon.interface';
import { Pokemon3dViewerComponent } from '../pokemon-3d-viewer/pokemon-3d-viewer.component';
import { IPokemonService } from '../../services/pokemon.service.interface';
import { IPokedexInteractionService } from '../../services/pokedex-interaction.service.interface';
import { ISfxService } from '../../services/sfx.service.interface';
import { ICryAudioService } from '../../services/cry-audio.service.interface';
import { IThemeService, PokedexTheme } from '../../services/theme.service.interface';

@Component({
  selector: 'app-left-screen',
  standalone: true,
  imports: [CommonModule, Pokemon3dViewerComponent],
  templateUrl: './left-screen.component.html',
  styleUrl: './left-screen.component.scss'
})
export class LeftScreenComponent {
  public readonly sfx: ISfxService;
  public readonly cryAudio: ICryAudioService;
  public readonly themeService: IThemeService;
  public readonly interactionService: IPokedexInteractionService;
  private readonly pokemonService: IPokemonService;
  
  @ViewChild('scrollContainer') scrollContainer!: ElementRef<HTMLDivElement>;
  @ViewChild(Pokemon3dViewerComponent) pokemon3dViewer?: Pokemon3dViewerComponent;

  pokemon = input<IPokemonDetails | null>(null);
  viewMode = input<'artwork' | 'details'>('artwork');
  isOpen = input<boolean>(false);

  onToggleView = output<void>();

  displayMode = signal<'2d' | '3d'>('3d');
  activeTab = signal<number>(0);
  tabs = ['BIOS', 'STATS', 'MOVES', 'DATA'];
  isLargeIndicatorFlashing = signal(false);

  private lastClickTime = 0;
  private lastClickX = 0;
  private lastClickY = 0;

  constructor(
    @Inject(ISfxService) sfx: ISfxService,
    @Inject(ICryAudioService) cryAudio: ICryAudioService,
    @Inject(IThemeService) themeService: IThemeService,
    @Inject(IPokedexInteractionService) interactionService: IPokedexInteractionService,
    @Inject(IPokemonService) pokemonService: IPokemonService
  ) {
    this.sfx = sfx;
    this.cryAudio = cryAudio;
    this.themeService = themeService;
    this.interactionService = interactionService;
    this.pokemonService = pokemonService;
  }
  
  onAreaInteractionStart(event: MouseEvent | TouchEvent): void {
    if (event instanceof MouseEvent) {
      this.lastClickX = event.clientX;
      this.lastClickY = event.clientY;
    } else if (event.touches.length > 0) {
      this.lastClickX = event.touches[0].clientX;
      this.lastClickY = event.touches[0].clientY;
    }
  }

  onAreaInteractionEnd(event: MouseEvent | TouchEvent): void {
    const currentTime = Date.now();
    const timeSinceLastClick = currentTime - this.lastClickTime;

    // Guard against emulated mouse events on mobile
    if (event instanceof MouseEvent && timeSinceLastClick < 50) {
      return;
    }

    const endX = 'changedTouches' in event ? event.changedTouches[0].clientX : event.clientX;
    const endY = 'changedTouches' in event ? event.changedTouches[0].clientY : event.clientY;
    const dist = Math.sqrt(Math.pow(endX - this.lastClickX, 2) + Math.pow(endY - this.lastClickY, 2));

    if (timeSinceLastClick < 350 && dist < 40) {
      this.interactionService.shellDoubleClick$.next('left');
      this.lastClickTime = 0;
    } else {
      this.lastClickTime = currentTime;
    }
  }

  changeTheme(theme: PokedexTheme) {
    this.sfx.play('pop');
    this.themeService.setTheme(theme);
  }

  triggerLightSweep() {
    this.sfx.play('pop');
    this.pokemonService.stopAnalysis();
    this.isLargeIndicatorFlashing.set(true);
    setTimeout(() => this.isLargeIndicatorFlashing.set(false), 500);
  }
  
  joystickPos = signal({ x: 0, y: 0 });
  private isDraggingJoystick = false;
  private joystickRadius = 12; 
  private lastTriggerTime = 0;
  private triggerInterval = 150; 

  pressedDir = signal<'up' | 'down' | 'left' | 'right' | null>(null);

  playCry() {
    const pk = this.pokemon();
    const cryUrl = pk?.cries?.legacy || pk?.cries?.latest;
    if (cryUrl) {
      this.cryAudio.play(cryUrl);
    }
  }

  onJoystickStart(event: PointerEvent) {
    this.lastClickTime = 0;
    const target = event.currentTarget as HTMLElement;
    target.setPointerCapture(event.pointerId);
    this.isDraggingJoystick = true;
    this.handleJoystickMove(event);
    event.stopPropagation();
  }

  handleJoystickMove(event: PointerEvent) {
    if (!this.isDraggingJoystick) return;
    const clientX = event.clientX;
    const clientY = event.clientY;
    const stickBase = document.getElementById('joystick-base');
    if (!stickBase) return;
    const rect = stickBase.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    let dx = clientX - centerX;
    let dy = clientY - centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance > this.joystickRadius) {
      dx = (dx / distance) * this.joystickRadius;
      dy = (dy / distance) * this.joystickRadius;
    }
    this.joystickPos.set({ x: dx, y: dy });
    this.detectJoystickAction(dx, dy);
    event.stopPropagation();
  }

  onJoystickEnd(event: PointerEvent) {
    if (this.isDraggingJoystick) {
      this.sfx.play('thud');
      this.isDraggingJoystick = false;
      this.joystickPos.set({ x: 0, y: 0 });
      event.stopPropagation();
    }
  }

  private detectJoystickAction(x: number, y: number) {
    if (this.viewMode() === 'artwork' && this.displayMode() === '3d') {
      this.pokemon3dViewer?.rotateCamera(x, -y);
      return;
    }
    const now = Date.now();
    if (now - this.lastTriggerTime < this.triggerInterval) return;
    const threshold = 8; 
    if (Math.abs(x) > Math.abs(y)) {
      if (x > threshold) { this.navigateTab('next'); this.lastTriggerTime = now; }
      else if (x < -threshold) { this.navigateTab('prev'); this.lastTriggerTime = now; }
    } else {
      if (y > threshold) { this.scrollContent('down'); this.lastTriggerTime = now; }
      else if (y < -threshold) { this.scrollContent('up'); this.lastTriggerTime = now; }
    }
  }

  onDPadPress(dir: 'up' | 'down' | 'left' | 'right') {
    this.lastClickTime = 0;
    this.sfx.play('click');
    this.pressedDir.set(dir);
    if (dir === 'up' || dir === 'down') this.scrollContent(dir);
    else this.navigateTab(dir === 'right' ? 'next' : 'prev');
  }

  onDPadRelease() {
    this.pressedDir.set(null);
  }

  recenter3d() {
    this.sfx.play('click');
    this.pokemon3dViewer?.resetCamera();
  }

  navigateTab(direction: 'prev' | 'next') {
    if (this.viewMode() === 'artwork' && this.displayMode() === '3d') {
      if (direction === 'next') this.pokemon3dViewer?.moveCamera('right');
      else this.pokemon3dViewer?.moveCamera('left');
      return;
    }
    this.activeTab.update(current => {
      if (direction === 'next') return (current + 1) % this.tabs.length;
      return current === 0 ? this.tabs.length - 1 : current - 1;
    });
  }

  scrollContent(direction: 'up' | 'down') {
    if (this.viewMode() === 'artwork' && this.displayMode() === '3d') {
      if (direction === 'up') this.pokemon3dViewer?.moveCamera('up');
      else this.pokemon3dViewer?.moveCamera('down');
      return;
    }
    if (!this.scrollContainer) return;
    const amount = 40;
    this.scrollContainer.nativeElement.scrollBy({
      top: direction === 'up' ? -amount : amount,
      behavior: 'smooth'
    });
  }
}
