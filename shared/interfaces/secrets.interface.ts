export type AISecretProvider = 'openai' | 'groq' | 'elevenlabs' | 'gemini' | 'local';

export interface ISaveSecretRequest {
  provider: AISecretProvider;
  value: string;
}

export interface IUserSecretsResponse {
  configuredProviders: AISecretProvider[];
}

export interface ISecretActionResponse {
  message: string;
}
