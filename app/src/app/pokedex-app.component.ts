import { Component, HostListener, inject } from '@angular/core';
import { ThemeService } from './services/theme.service';

@Component({
  selector: 'pokedex',
  templateUrl: './pokedex-app.component.html',
  styleUrl: './pokedex-app.component.scss'
})
export class PokedexAppComponent {
  private readonly themeService = inject(ThemeService);

  @HostListener('contextmenu', ['$event'])
  onContextMenu(event: Event) {
    event.preventDefault();
  }
}
