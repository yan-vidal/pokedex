import { Injectable, InternalServerErrorException } from '@nestjs/common';
import * as crypto from 'crypto';
import { EncryptionResult, IEncryptionService } from './encryption.service.interface';

@Injectable()
export class NodeCryptoEncryptionService implements IEncryptionService {
    private readonly algorithm = 'aes-256-gcm';

    /**
     * Encrypts a string using AES-256-GCM
     * @param value The plain text string to encrypt
     * @param masterKey A 32-byte master key (hex string)
     */
    encrypt(value: string, masterKey: string): EncryptionResult {
        try {
            const iv = crypto.randomBytes(12); // GCM standard IV length
            const key = Buffer.from(masterKey, 'hex');
            
            if (key.length !== 32) {
                throw new Error('Master key must be 32 bytes (64 hex characters)');
            }

            const cipher = crypto.createCipheriv(this.algorithm, key, iv);
            
            let encrypted = cipher.update(value, 'utf8', 'hex');
            encrypted += cipher.final('hex');
            
            const authTag = cipher.getAuthTag().toString('hex');

            return {
                encryptedValue: encrypted,
                iv: iv.toString('hex'),
                authTag: authTag
            };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown encryption error';
            throw new InternalServerErrorException('Encryption failed: ' + errorMessage);
        }
    }

    /**
     * Decrypts a string using AES-256-GCM
     * @param encryptedData The encrypted data package
     * @param masterKey A 32-byte master key (hex string)
     */
    decrypt(encryptedData: EncryptionResult, masterKey: string): string {
        try {
            const { encryptedValue, iv, authTag } = encryptedData;
            const key = Buffer.from(masterKey, 'hex');
            
            if (key.length !== 32) {
                throw new Error('Master key must be 32 bytes (64 hex characters)');
            }

            const decipher = crypto.createDecipheriv(
                this.algorithm, 
                key, 
                Buffer.from(iv, 'hex')
            );
            
            decipher.setAuthTag(Buffer.from(authTag, 'hex'));
            
            let decrypted = decipher.update(encryptedValue, 'hex', 'utf8');
            decrypted += decipher.final('utf8');
            
            return decrypted;
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown decryption error';
            throw new InternalServerErrorException('Decryption failed: ' + errorMessage);
        }
    }
}
