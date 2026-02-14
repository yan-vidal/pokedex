import { Component, output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ISfxService } from '../../services/sfx.service.interface';

@Component({
  selector: 'app-virtual-keyboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './virtual-keyboard.component.html',
  styleUrl: './virtual-keyboard.component.scss'
})
export class VirtualKeyboardComponent {
  private readonly sfx = inject(ISfxService);
  onKeyPress = output<string>();

  rows = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['Z', 'X', 'C', 'V', 'B', 'N', 'M', 'DEL']
  ];

  handleKey(key: string) {
    this.sfx.play('keyboard');
    this.onKeyPress.emit(key);
  }
}
