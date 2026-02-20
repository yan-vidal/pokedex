import { Injectable, Inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { IPokemonList, IPokemonDetails } from '@shared/interfaces/pokemon.interface';
import { environment } from '../../environments/environment';
import { IPokemonService } from './pokemon.service.interface';
import { PokedexVoiceService } from './pokedex-voice.service';
import { IAuthService } from './auth.service.interface';
import { IPokedexLiveAudioService } from './pokedex-live-audio.service.interface';
import { IPokedexInteractionService } from './pokedex-interaction.service.interface';
import { IPokedexWebSocketService } from './pokedex-websocket.service.interface';
import { Subscription } from 'rxjs';

@Injectable()
export class PokemonService implements IPokemonService {
  private readonly apiUrl = `${environment.apiUrl}/pokemon`;
  private readonly aiApiUrl = `${environment.apiUrl}/ai/analyze`;
  private activeAnalysisSubscription: Subscription | null = null;

  constructor(
    private readonly http: HttpClient,
    private readonly voiceService: PokedexVoiceService,
    @Inject(IPokedexLiveAudioService) private readonly liveAudioService: IPokedexLiveAudioService,
    @Inject(IAuthService) private readonly authService: IAuthService,
    @Inject(IPokedexInteractionService) private readonly interactionService: IPokedexInteractionService,
    @Inject(IPokedexWebSocketService) private readonly wsService: IPokedexWebSocketService
  ) {}

  getPokemons(limit: number = 20, offset: number = 0, search?: string): Observable<IPokemonList> {
    const params: any = { limit, offset };
    if (search) params.search = search;
    return this.http.get<IPokemonList>(this.apiUrl, { params });
  }

  getPokemonDetails(nameOrId: string): Observable<IPokemonDetails> {
    return this.http.get<IPokemonDetails>(`${this.apiUrl}/${nameOrId}`);
  }

  stopAnalysis(): void {
    if (this.activeAnalysisSubscription) {
      this.activeAnalysisSubscription.unsubscribe();
      this.activeAnalysisSubscription = null;
    }
    this.voiceService.stop();
    this.liveAudioService.stop();
    this.interactionService.setThinking(false);
    this.interactionService.setSpeaking(false);
  }

  async analyzePokemon(name: string, mode: 'text' | 'live' | 'audio' = 'live'): Promise<void> {
    const startTime = Date.now();
    console.log(`[FRONT] [${startTime}] Starting AI request for ${name} via WebSocket (Mode: ${mode})...`);
    
    try {
      // Unsubscribe from any active analysis
      if (this.activeAnalysisSubscription) {
        this.activeAnalysisSubscription.unsubscribe();
        this.activeAnalysisSubscription = null;
      }

      this.voiceService.stop();
      this.liveAudioService.stop();
      this.interactionService.setThinking(true);
      this.interactionService.setSpeaking(false);

      let firstChunkReceived = false;
      let sentenceBuffer = '';
      const decoder = new TextDecoder();

      this.activeAnalysisSubscription = this.wsService.analyze(
        name, 
        mode,
        'gemini',
        'quality'
      ).subscribe({
        next: (event) => {
          if (event.type === 'chunk') {
            if (!firstChunkReceived) {
              console.log(`[FRONT] [${Date.now()}] First WebSocket chunks received! Latency: ${Date.now() - startTime}ms`);
              firstChunkReceived = true;
              this.interactionService.setThinking(false);
            }

            if (mode === 'live' || mode === 'audio') {
              this.liveAudioService.playChunk(event.data);
            } else {
              const chunk = typeof event.data === 'string'
                ? event.data
                : decoder.decode(event.data, { stream: true });
              
              sentenceBuffer += chunk;
              const sentenceEndRegex = /[.!?]/;
              if (sentenceEndRegex.test(chunk)) {
                this.voiceService.speak(sentenceBuffer, false);
                sentenceBuffer = '';
              }
            }
          }
        },
        complete: () => {
          if (mode === 'text' && sentenceBuffer.trim()) {
            this.voiceService.speak(sentenceBuffer, false);
          }
          console.log(`[FRONT] WebSocket analysis complete for ${name}`);
        },
        error: (err) => {
          this.interactionService.setThinking(false);
          this.interactionService.setSpeaking(false);
          console.error('WebSocket analysis error:', err);
        }
      });
    } catch (error) {
      this.interactionService.setThinking(false);
      this.interactionService.setSpeaking(false);
      console.error('Error initiating WebSocket analysis:', error);
    }
  }
}
