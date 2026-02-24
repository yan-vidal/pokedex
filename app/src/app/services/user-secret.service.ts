import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { IUserSecretsResponse, ISecretActionResponse, AISecretProvider } from '@shared';
import { environment } from '../../environments/environment';
import { IUserSecretService } from './user-secret.service.interface';

@Injectable({
  providedIn: 'root'
})
export class UserSecretService extends IUserSecretService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  override saveSecret(provider: AISecretProvider, value: string): Observable<ISecretActionResponse> {
    return this.http.post<ISecretActionResponse>(`${this.apiUrl}/secrets`, { provider, value });
  }

  override listSecrets(): Observable<IUserSecretsResponse> {
    return this.http.get<IUserSecretsResponse>(`${this.apiUrl}/secrets`);
  }

  override deleteSecret(provider: AISecretProvider): Observable<ISecretActionResponse> {
    return this.http.delete<ISecretActionResponse>(`${this.apiUrl}/secrets/${provider}`);
  }
}
