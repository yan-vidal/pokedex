export abstract class IPokedexLiveAudioService {

  abstract playChunk(pcmData: ArrayBuffer): Promise<void>;
  abstract stop(): void;
}
