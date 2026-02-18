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

@Injectable()
export class PokemonService implements IPokemonService {
  private readonly apiUrl = `${environment.apiUrl}/pokemon`;
  private readonly aiApiUrl = `${environment.apiUrl}/ai/analyze`;

  constructor(
    private readonly http: HttpClient,
    private readonly voiceService: PokedexVoiceService,
    @Inject(IPokedexLiveAudioService) private readonly liveAudioService: IPokedexLiveAudioService,
    @Inject(IAuthService) private readonly authService: IAuthService,
    @Inject(IPokedexInteractionService) private readonly interactionService: IPokedexInteractionService
  ) {}

  getPokemons(limit: number = 20, offset: number = 0, search?: string): Observable<IPokemonList> {
    const params: any = { limit, offset };
    if (search) params.search = search;
    return this.http.get<IPokemonList>(this.apiUrl, { params });
  }

  getPokemonDetails(nameOrId: string): Observable<IPokemonDetails> {
    return this.http.get<IPokemonDetails>(`${this.apiUrl}/${nameOrId}`);
  }

  async analyzePokemon(name: string, mode: 'text' | 'live' | 'audio' = 'live'): Promise<void> {
    const token = this.authService.getToken();
    const startTime = Date.now();
    console.log(`[FRONT] [${startTime}] Starting AI request for ${name}...`);
    
    try {
      this.voiceService.stop();
      this.liveAudioService.stop();
      this.interactionService.setThinking(true);
      this.interactionService.setSpeaking(false);

      const response = await fetch(this.aiApiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          name, 
          responseMode: mode,
          ttsProvider: 'gemini',
          ttsMode: 'quality'
        })
      });

      if (!response.ok) {
        this.interactionService.setThinking(false);
        throw new Error('Failed to fetch analysis');
      }

      const reader = response.body?.getReader();
      if (!reader) {
        this.interactionService.setThinking(false);
        return;
      }

      if (mode === 'live' || mode === 'audio') {
        let firstByteReceived = false;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          if (!firstByteReceived) {
            console.log(`[FRONT] [${Date.now()}] First audio bytes received! Latency: ${Date.now() - startTime}ms`);
            firstByteReceived = true;
            this.interactionService.setThinking(false);
            this.interactionService.setSpeaking(true);
          }
          
          await this.liveAudioService.playChunk(value.buffer);
        }
      } else {
        const decoder = new TextDecoder();
        let sentenceBuffer = '';
        let firstChunk = true;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          if (firstChunk) {
            this.interactionService.setThinking(false);
            this.interactionService.setSpeaking(true);
            firstChunk = false;
          }

          const chunk = decoder.decode(value, { stream: true });
          sentenceBuffer += chunk;
          const sentenceEndRegex = /[.!?]/;
          if (sentenceEndRegex.test(chunk)) {
            this.voiceService.speak(sentenceBuffer, false);
            sentenceBuffer = '';
          }
        }
        if (sentenceBuffer.trim()) {
          this.voiceService.speak(sentenceBuffer, false);
        }
        this.interactionService.setSpeaking(false);
      }
    } catch (error) {
      this.interactionService.setThinking(false);
      this.interactionService.setSpeaking(false);
      console.error('Error in AI analysis stream:', error);
    }
  }
}
