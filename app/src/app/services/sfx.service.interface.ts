export abstract class ISfxService {
  abstract play(type: SoundType, volumeOverride?: number): void;
}

export type SoundType = 
  | 'correct' 
  | 'incorrect' 
  | 'record' 
  | 'achievement' 
  | 'pop' 
  | 'click' 
  | 'whoosh' 
  | 'keyboard' 
  | 'thud'
  | 'crt'
  | 'zoom-in'
  | 'zoom-out';
