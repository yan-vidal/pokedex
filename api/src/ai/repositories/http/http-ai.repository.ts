import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { lastValueFrom } from 'rxjs';
import { IPokemonAnalysisRequest } from '@shared';
import { IAIRepository } from '../ai.repository.interface';
import { Readable } from 'stream';

@Injectable()
export class HttpAIRepository implements IAIRepository {
    private readonly aiServiceUrl: string;
    private readonly socketPath: string | undefined;
    private readonly logger = new Logger(HttpAIRepository.name);

    constructor(
        private readonly httpService: HttpService,
        private readonly configService: ConfigService
    ) {
        this.socketPath = this.configService.get<string>('AI_SERVICE_SOCKET_PATH');
        
        if (this.socketPath) {
            this.aiServiceUrl = 'http://localhost/api/analysis/pokemon';
            this.logger.log(`[IPC] Connecting to AI Service via Unix Socket: ${this.socketPath}`);
        } else {
            const baseUrl = this.configService.get<string>('AI_SERVICE_URL') || 'http://localhost:3001';
            this.aiServiceUrl = `${baseUrl}/api/analysis/pokemon`;
            this.logger.log(`[NETWORK] Connecting to AI Service via TCP: ${this.aiServiceUrl}`);
        }
    }

    async getAnalysisStream(data: IPokemonAnalysisRequest): Promise<Readable> {
        try {
            const response = await lastValueFrom(
                this.httpService.post(this.aiServiceUrl, data, {
                    responseType: 'stream',
                    ...(this.socketPath ? { socketPath: this.socketPath } : {})
                })
            );
            return response.data as Readable;
        } catch (error) {
            this.logger.error('Error calling AI Service Repository:', error);
            throw new InternalServerErrorException('AI analysis backend is unreachable');
        }
    }
}
