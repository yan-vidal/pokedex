import { Injectable, Inject, OnDestroy } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Observable, Subject } from 'rxjs';
import { environment } from '../../environments/environment';
import { IPokedexWebSocketService } from './pokedex-websocket.service.interface';
import { IAnalysisEvent } from '@shared';

type ChunkHandler = (chunk: ArrayBuffer | string) => void;
type DoneHandler = () => void;
type ErrorHandler = (error: IAnalysisEvent) => void;

@Injectable()
export class PokedexWebSocketService extends IPokedexWebSocketService implements OnDestroy {
  private socket: Socket | null = null;
  
  private readonly baseUrl = environment.apiUrl.split('/api')[0];

  constructor() {
    super();
  }

  override connect(): void {
    // Disconnect any existing socket to ensure clean state with new token
    if (this.socket) {
      this.socket.disconnect();
    }

    const token = localStorage.getItem('pokedex_token');
    
    this.socket = io(`${this.baseUrl}/ai`, {
      auth: { token },
      transports: ['websocket'],
      forceNew: true // Ensure a fresh connection
    });

    this.socket.on('connect', () => {
      console.log('[WS] Connected to AI gateway');
    });

    this.socket.on('disconnect', (reason: string) => {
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
  ): Observable<IAnalysisEvent> {
    if (!this.socket?.connected) {
      this.connect();
    }

    const subject = new Subject<IAnalysisEvent>();

    if (!this.socket) {
      const errorEvent: IAnalysisEvent = { type: 'error', message: 'Socket not initialized' };
      subject.error(errorEvent);
      return subject.asObservable();
    }

    const onChunk: ChunkHandler = (chunk: ArrayBuffer | string) => {
      subject.next({ type: 'chunk', data: chunk });
    };

    const onDone: DoneHandler = () => {
      this.cleanup(onChunk, onDone, onError);
      subject.complete();
    };

    const onError: ErrorHandler = (error: IAnalysisEvent) => {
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

  private cleanup(onChunk: ChunkHandler, onDone: DoneHandler, onError: ErrorHandler) {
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
