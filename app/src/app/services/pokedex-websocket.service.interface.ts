import { Observable } from 'rxjs';

export abstract class IPokedexWebSocketService {
  abstract connect(): void;
  abstract disconnect(): void;
  abstract analyze(name: string, mode: 'text' | 'live' | 'audio'): Observable<any>;
  abstract isConnected(): boolean;
}
