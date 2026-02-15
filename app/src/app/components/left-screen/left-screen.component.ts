import { Component, input, signal, ViewChild, ElementRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IPokemonDetails } from '@shared/interfaces/pokemon.interface';
import { Pokemon3dViewerComponent } from '../pokemon-3d-viewer/pokemon-3d-viewer.component';
import { ISfxService } from '../../services/sfx.service.interface';
import { ICryAudioService } from '../../services/cry-audio.service.interface';
import { ThemeService, PokedexTheme } from '../../services/theme.service';

@Component({
  selector: 'app-left-screen',
  standalone: true,
  imports: [CommonModule, Pokemon3dViewerComponent],
  templateUrl: './left-screen.component.html',
  styleUrl: './left-screen.component.scss'
})
export class LeftScreenComponent {
  public readonly sfx = inject(ISfxService);
  public readonly cryAudio = inject(ICryAudioService);
  public readonly themeService = inject(ThemeService);
  
  @ViewChild('scrollContainer') scrollContainer!: ElementRef<HTMLDivElement>;
  @ViewChild(Pokemon3dViewerComponent) pokemon3dViewer?: Pokemon3dViewerComponent;

  pokemon = input<IPokemonDetails | null>(null);
  viewMode = input<'artwork' | 'details'>('artwork');
  isOpen = input<boolean>(false);

  displayMode = signal<'2d' | '3d'>('3d');
  activeTab = signal<number>(0);
  tabs = ['BIOS', 'STATS', 'MOVES', 'DATA'];
  isLargeIndicatorFlashing = signal(false);

  changeTheme(theme: PokedexTheme) {
    this.sfx.play('pop');
    this.themeService.setTheme(theme);
  }

  triggerLightSweep() {
    this.sfx.play('pop');
    this.isLargeIndicatorFlashing.set(true);
    setTimeout(() => this.isLargeIndicatorFlashing.set(false), 500);
  }
  
  // Joystick State
  joystickPos = signal({ x: 0, y: 0 });
  private isDraggingJoystick = false;
  private joystickRadius = 12; 
  private lastTriggerTime = 0;
  private triggerInterval = 150; 

  // D-pad State for animation
  pressedDir = signal<'up' | 'down' | 'left' | 'right' | null>(null);

  playCry() {
    const pk = this.pokemon();
    const cryUrl = pk?.cries?.legacy || pk?.cries?.latest;
    if (cryUrl) {
      this.cryAudio.play(cryUrl);
    }
  }

  onJoystickStart(event: PointerEvent) {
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
