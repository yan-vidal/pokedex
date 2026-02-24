import {
    WebSocketGateway,
    SubscribeMessage,
    MessageBody,
    ConnectedSocket,
    OnGatewayConnection,
    OnGatewayDisconnect,
    WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Inject, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as jwt from 'jsonwebtoken';
import { IAIService } from '../services/ai.service.interface';
import { AI_SERVICE_TOKEN } from '../../common/constants/repository.constants';
import { AnalyzePokemonDto } from '../dtos/analyze-pokemon.dto';

@WebSocketGateway({
    namespace: 'ai',
    cors: {
        origin: '*',
    },
})
export class AIGateway implements OnGatewayConnection, OnGatewayDisconnect {
    private readonly logger = new Logger(AIGateway.name);
    private activeStreams = new Map<string, any>();

    @WebSocketServer()
    server!: Server;

    constructor(
        @Inject(AI_SERVICE_TOKEN)
        private readonly aiService: IAIService,
        private readonly configService: ConfigService
    ) {}

    async handleConnection(client: Socket) {
        try {
            const token = client.handshake.auth.token || client.handshake.headers.authorization?.split(' ')[1];
            if (!token) {
                this.logger.log(`Client connected as guest: ${client.id}`);
                return;
            }

            const secret = this.configService.get<string>('JWT_SECRET') || 'temporary-secret-key';
            const payload = jwt.verify(token, secret) as { sub: string };
            
            // Store user identity in socket data for later use in subscribers
            client.data.userId = payload.sub;
            
            this.logger.log(`Client connected: ${client.id} (User: ${payload.sub})`);
        } catch (error) {
            this.logger.warn(`Connection guest/unauthorized for client ${client.id}: ${error instanceof Error ? error.message : 'Invalid Token'}`);
            // Don't disconnect, allow guest access with limited features
        }
    }

    handleDisconnect(client: Socket) {
        this.logger.log(`Client disconnected: ${client.id}`);
    }

    @SubscribeMessage('analyze')
    async handleAnalyze(
        @MessageBody() data: AnalyzePokemonDto,
        @ConnectedSocket() client: Socket
    ) {
        const { name, responseMode = 'live', ttsProvider, ttsMode } = data;
        const startTime = Date.now();
        const userId = client.data.userId as string | undefined;

        if (this.activeStreams.has(client.id)) {
            const oldStream = this.activeStreams.get(client.id);
            if (oldStream && typeof oldStream.destroy === 'function') {
                this.logger.log(`[WS] Terminating old stream for client ${client.id}`);
                oldStream.destroy();
            }
            this.activeStreams.delete(client.id);
        }

        this.logger.log(`[WS] Starting analysis for: ${name} (User: ${userId || 'GUEST'}, Client: ${client.id})`);

        try {
            // userId can be undefined here for guests
            const stream = await this.aiService.analyzePokemon(userId, name, responseMode, ttsProvider, ttsMode);
            
            this.activeStreams.set(client.id, stream);

            stream.on('data', (chunk: Buffer) => {
                client.emit('analysis-chunk', chunk);
            });

            stream.on('end', () => {
                const duration = Date.now() - startTime;
                this.logger.log(`[WS] Analysis finished for ${name}. Total duration: ${duration}ms`);
                this.activeStreams.delete(client.id);
                client.emit('analysis-done');
            });

            stream.on('error', (error) => {
                this.logger.error(`[WS] Stream error for ${name}:`, error);
                this.activeStreams.delete(client.id);
                client.emit('analysis-error', { message: 'Stream processing failed' });
            });

        } catch (error) {
            const message = error instanceof Error ? error.message : 'Failed to start analysis';
            this.logger.error(`[WS] Failed to start analysis for ${name}:`, error);
            this.activeStreams.delete(client.id);
            client.emit('analysis-error', { message });
        }
    }
}
