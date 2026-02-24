import { IsString, IsNotEmpty, IsOptional, IsIn } from 'class-validator';

export class AnalyzePokemonDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsOptional()
  @IsString()
  @IsIn(['text', 'live', 'audio'])
  responseMode?: 'text' | 'live' | 'audio';

  @IsOptional()
  @IsString()
  @IsIn(['openai', 'elevenlabs', 'gemini'])
  ttsProvider?: 'elevenlabs' | 'openai' | 'gemini';

  @IsOptional()
  @IsString()
  @IsIn(['quality', 'fast'])
  ttsMode?: 'quality' | 'fast';
}
