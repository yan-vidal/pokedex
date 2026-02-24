export interface EncryptionResult {
    encryptedValue: string;
    iv: string;
    authTag: string;
}

export interface IEncryptionService {
    /**
     * Encrypts a string using a master key
     * @param value The plain text string to encrypt
     * @param masterKey A 32-byte master key (hex string)
     */
    encrypt(value: string, masterKey: string): EncryptionResult;

    /**
     * Decrypts a string using a master key
     * @param encryptedData The encrypted data package
     * @param masterKey A 32-byte master key (hex string)
     */
    decrypt(encryptedData: EncryptionResult, masterKey: string): string;
}
