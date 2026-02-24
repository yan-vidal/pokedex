import { IsString, IsNotEmpty, IsEnum } from 'class-validator';

export enum AIProvider {
    OPENAI = 'openai',
    ELEVENLABS = 'elevenlabs',
    GEMINI = 'gemini'
}

export class SaveSecretDto {
    @IsEnum(AIProvider, { message: 'Provider must be one of: openai, elevenlabs, gemini' })
    @IsNotEmpty()
    provider!: string;

    @IsString()
    @IsNotEmpty()
    value!: string;
}
