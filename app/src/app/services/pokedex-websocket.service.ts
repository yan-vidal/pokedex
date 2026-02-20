import { Injectable, Inject, OnDestroy } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Observable, Subject } from 'rxjs';
import { environment } from '../../environments/environment';
import { IAuthService } from './auth.service.interface';
import { IPokedexWebSocketService } from './pokedex-websocket.service.interface';

@Injectable()
export class PokedexWebSocketService extends IPokedexWebSocketService implements OnDestroy {
  private socket: Socket | null = null;
  
  private readonly baseUrl = environment.apiUrl.split('/api')[0];

  constructor(
    @Inject(IAuthService) private readonly authService: IAuthService
  ) {
    super();
  }

  override connect(): void {
    if (this.socket?.connected) return;

    const token = this.authService.getToken();
    
    this.socket = io(`${this.baseUrl}/ai`, {
      auth: { token },
      transports: ['websocket'],
    });

    this.socket.on('connect', () => {
      console.log('[WS] Connected to AI gateway');
    });

    this.socket.on('disconnect', (reason) => {
      console.log('[WS] Disconnected from AI gateway:', reason);
    });
  }

  override disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  override isConnected(): boolean {
    return !!this.socket?.connected;
  }

  override analyze(
    name: string, 
    mode: 'text' | 'live' | 'audio' = 'live',
    ttsProvider: string = 'elevenlabs',
    ttsMode: 'quality' | 'fast' = 'quality'
  ): Observable<any> {
    if (!this.socket?.connected) {
      this.connect();
    }

    const subject = new Subject<any>();

    if (!this.socket) {
      subject.error('Socket not initialized');
      return subject.asObservable();
    }

    const onChunk = (chunk: ArrayBuffer) => {
      subject.next({ type: 'chunk', data: chunk });
    };

    const onDone = () => {
      this.cleanup(onChunk, onDone, onError);
      subject.complete();
    };

    const onError = (error: any) => {
      console.error('[WS] Analysis error:', error);
      this.cleanup(onChunk, onDone, onError);
      subject.error(error);
    };

    this.socket.on('analysis-chunk', onChunk);
    this.socket.on('analysis-done', onDone);
    this.socket.on('analysis-error', onError);

    this.socket.emit('analyze', { 
      name, 
      responseMode: mode,
      ttsProvider,
      ttsMode
    });

    return subject.asObservable();
  }

  private cleanup(onChunk: any, onDone: any, onError: any) {
    if (this.socket) {
      this.socket.off('analysis-chunk', onChunk);
      this.socket.off('analysis-done', onDone);
      this.socket.off('analysis-error', onError);
    }
  }

  ngOnDestroy(): void {
    this.disconnect();
  }
}
