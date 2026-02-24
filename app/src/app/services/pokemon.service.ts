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
import { IUserSettingsService } from './user-settings.service.interface';
import { Subscription } from 'rxjs';
import { IAnalysisEvent } from '@shared';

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
    @Inject(IPokedexWebSocketService) private readonly wsService: IPokedexWebSocketService,
    @Inject(IUserSettingsService) private readonly settingsService: IUserSettingsService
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

      const settings = this.settingsService.allSettings();
      const uiProvider = settings?.ia.selectedProvider || 'local';
      
      // If local is selected, we only need text from the backend
      const effectiveMode = uiProvider === 'local' ? 'text' : mode;
      const ttsProvider = uiProvider === 'local' ? undefined : uiProvider;
      const ttsMode = settings?.ia.selectedMode === 'live' ? 'fast' : 'quality';

      this.activeAnalysisSubscription = this.wsService.analyze(
        name, 
        effectiveMode,
        ttsProvider,
        ttsMode
      ).subscribe({
        next: (event: IAnalysisEvent) => {
          if (event.type === 'chunk' && event.data) {
            if (!firstChunkReceived) {
              console.log(`[FRONT] [${Date.now()}] First WebSocket chunks received! Latency: ${Date.now() - startTime}ms`);
              firstChunkReceived = true;
              this.interactionService.setThinking(false);
            }

            if (effectiveMode === 'live' || effectiveMode === 'audio') {
              this.liveAudioService.playChunk(event.data as ArrayBuffer);
            } else {
              const chunk = typeof event.data === 'string'
                ? event.data
                : decoder.decode(event.data as ArrayBuffer, { stream: true });
              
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
          if (effectiveMode === 'text' && sentenceBuffer.trim()) {
            this.voiceService.speak(sentenceBuffer, false);
          }
          console.log(`[FRONT] WebSocket analysis complete for ${name}`);
        },
        error: (err: IAnalysisEvent) => {
          this.interactionService.setThinking(false);
          this.interactionService.setSpeaking(false);
          this.interactionService.setErrorMessage(err.message || 'Analysis failed');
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
