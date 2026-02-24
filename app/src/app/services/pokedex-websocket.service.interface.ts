import { Observable } from 'rxjs';
import { IAnalysisEvent } from '@shared';

export abstract class IPokedexWebSocketService {
  abstract connect(): void;
  abstract disconnect(): void;
  abstract analyze(
    name: string, 
    mode: 'text' | 'live' | 'audio',
    ttsProvider?: string,
    ttsMode?: 'quality' | 'fast'
  ): Observable<IAnalysisEvent>;
  abstract isConnected(): boolean;
}
