import { Observable } from 'rxjs';
import { IUserSecretsResponse, ISecretActionResponse, AISecretProvider } from '@shared';

export abstract class IUserSecretService {
  /**
   * Saves or updates a user secret for a specific AI provider
   */
  abstract saveSecret(provider: AISecretProvider, value: string): Observable<ISecretActionResponse>;

  /**
   * Lists all provider names that the user has currently configured
   */
  abstract listSecrets(): Observable<IUserSecretsResponse>;

  /**
   * Removes a secret for a specific provider
   */
  abstract deleteSecret(provider: AISecretProvider): Observable<ISecretActionResponse>;
}
