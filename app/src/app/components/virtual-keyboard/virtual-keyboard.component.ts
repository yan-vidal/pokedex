import { Component, output, inject, signal, computed } from '@angular/core';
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

  keyboardMode = signal<'alpha' | 'numeric'>('alpha');

  private alphaRows = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['?123', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'DEL']
  ];

  private numericRows = [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
    ['@', '.', '-', '_', '+', '!', '#', '$', '%', '&'],
    ['ABC', '(', ')', '*', '?', '/', ':', ';', 'DEL']
  ];

  currentRows = computed(() => {
    return this.keyboardMode() === 'alpha' ? this.alphaRows : this.numericRows;
  });

  handleKey(key: string) {
    this.sfx.play('keyboard');
    
    if (key === '?123') {
      this.keyboardMode.set('numeric');
    } else if (key === 'ABC') {
      this.keyboardMode.set('alpha');
    } else {
      this.onKeyPress.emit(key);
    }
  }
}
