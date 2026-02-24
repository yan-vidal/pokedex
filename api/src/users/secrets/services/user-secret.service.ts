import { Injectable, Inject, ForbiddenException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Types } from 'mongoose';
import { IUserSecretService } from './user-secret.service.interface';
import { IUserSecretRepository } from '../repositories/user-secret.repository.interface';
import { IEncryptionService } from '../../../common/encryption/encryption.service.interface';
import { ICacheService } from '../../../common/cache/cache.service.interface';
import { 
    USER_SECRET_REPOSITORY_TOKEN, 
    ENCRYPTION_SERVICE_TOKEN 
} from '../../../common/constants/repository.constants';

@Injectable()
export class UserSecretService implements IUserSecretService {
    private readonly logger = new Logger(UserSecretService.name);
    private readonly CACHE_TTL = 30 * 60 * 1000; // 30 minutes
    private readonly CACHE_PREFIX = 'user_secret:';

    constructor(
        @Inject(USER_SECRET_REPOSITORY_TOKEN)
        private readonly secretRepository: IUserSecretRepository,
        @Inject(ENCRYPTION_SERVICE_TOKEN)
        private readonly encryptionService: IEncryptionService,
        private readonly cacheService: ICacheService,
        private readonly configService: ConfigService
    ) {}

    /**
     * Obtains the master key from the configuration (Infisical)
     */
    private getMasterKey(): string {
        const masterKey = this.configService.get<string>('ENCRYPTION_MASTER_KEY');

        if (!masterKey) {
            throw new Error('ENCRYPTION_MASTER_KEY is not defined in environment');
        }
        return masterKey;
    }

    async saveSecret(userId: string, provider: string, plainValue: string): Promise<void> {
        this.logger.log(`Saving secret for user ${userId} and provider ${provider}`);
        
        const masterKey = this.getMasterKey();
        const encrypted = this.encryptionService.encrypt(plainValue, masterKey);

        await this.secretRepository.createOrUpdate({
            userId: new Types.ObjectId(userId),
            provider,
            encryptedValue: encrypted.encryptedValue,
            iv: encrypted.iv,
            authTag: encrypted.authTag
        });

        // Clear cache to force next request to use new key
        await this.cacheService.delete(`${this.CACHE_PREFIX}${userId}:${provider}`);
    }

    async getSecret(userId: string, provider: string): Promise<string> {
        const cacheKey = `${this.CACHE_PREFIX}${userId}:${provider}`;
        
        // 1. Try Cache
        const cachedValue = await this.cacheService.get<string>(cacheKey);
        if (cachedValue) return cachedValue;

        // 2. Try DB
        const secret = await this.secretRepository.findByUserAndProvider(userId, provider);
        if (!secret) {
            this.logger.warn(`User ${userId} attempted to use ${provider} without configured key`);
            throw new ForbiddenException(`API Key for ${provider} not configured`);
        }

        // 3. Decrypt
        const masterKey = this.getMasterKey();
        const decryptedValue = this.encryptionService.decrypt({
            encryptedValue: secret.encryptedValue,
            iv: secret.iv,
            authTag: secret.authTag
        }, masterKey);

        // 4. Populate Cache (30 min)
        await this.cacheService.set(cacheKey, decryptedValue, this.CACHE_TTL);

        return decryptedValue;
    }

    async deleteSecret(userId: string, provider: string): Promise<void> {
        await this.secretRepository.deleteByUserAndProvider(userId, provider);
        await this.cacheService.delete(`${this.CACHE_PREFIX}${userId}:${provider}`);
    }

    async getProviders(userId: string): Promise<string[]> {
        return await this.secretRepository.findAllProvidersByUserId(userId);
    }
}
