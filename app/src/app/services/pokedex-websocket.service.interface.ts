import { Observable } from 'rxjs';

export abstract class IPokedexWebSocketService {
  abstract connect(): void;
  abstract disconnect(): void;
  abstract analyze(
    name: string, 
    mode: 'text' | 'live' | 'audio',
    ttsProvider?: string,
    ttsMode?: 'quality' | 'fast'
  ): Observable<any>;
  abstract isConnected(): boolean;
}
