export interface IUserSecretService {
    /**
     * Saves or updates a secret for a user and provider.
     * Encrypts the value before saving and clears any existing cache.
     */
    saveSecret(userId: string, provider: string, plainValue: string): Promise<void>;

    /**
     * Gets a decrypted secret for a user and provider. 
     * Uses cache (30min) or falls back to DB.
     * Throws 403 Forbidden if not found.
     */
    getSecret(userId: string, provider: string): Promise<string>;

    /**
     * Deletes a secret and clears cache.
     */
    deleteSecret(userId: string, provider: string): Promise<void>;

    /**
     * Returns a list of provider names configured by the user.
     * Useful for the UI to show active integrations.
     */
    getProviders(userId: string): Promise<string[]>;
}
