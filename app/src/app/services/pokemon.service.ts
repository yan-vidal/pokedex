import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { IPokemonList, IPokemonDetails } from '@shared/interfaces/pokemon.interface';
import { environment } from '../../environments/environment';
import { IPokemonService } from './pokemon.service.interface';
import { PokedexVoiceService } from './pokedex-voice.service';
import { IAuthService } from './auth.service.interface';
import { IPokedexLiveAudioService } from './pokedex-live-audio.service.interface';

@Injectable({
  providedIn: 'root'
})
export class PokemonService implements IPokemonService {
  private readonly http = inject(HttpClient);
  private readonly voiceService = inject(PokedexVoiceService);
  private readonly liveAudioService = inject(IPokedexLiveAudioService);
  private readonly authService = inject(IAuthService);
  private readonly apiUrl = `${environment.apiUrl}/pokemon`;
  private readonly aiApiUrl = `${environment.apiUrl}/ai/analyze`;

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

      const response = await fetch(this.aiApiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name, responseMode: mode })
      });

      if (!response.ok) throw new Error('Failed to fetch analysis');

      if (mode === 'audio') {
        const blob = await response.blob();
        const arrayBuffer = await blob.arrayBuffer();
        console.log(`[FRONT] [${Date.now()}] TTS Audio received! Size: ${blob.size} bytes. Latency: ${Date.now() - startTime}ms`);
        await this.liveAudioService.playChunk(arrayBuffer);
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) return;

      if (mode === 'live') {
        let firstByteReceived = false;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          if (!firstByteReceived) {
            console.log(`[FRONT] [${Date.now()}] First audio bytes received! Latency: ${Date.now() - startTime}ms`);
            firstByteReceived = true;
          }
          
          await this.liveAudioService.playChunk(value.buffer);
        }
      } else {
        const decoder = new TextDecoder();
        let sentenceBuffer = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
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
      }
    } catch (error) {
      console.error('Error in AI analysis stream:', error);
    }
  }
}
