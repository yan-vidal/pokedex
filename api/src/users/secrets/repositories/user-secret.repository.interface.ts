import { IUserSecret } from '../schemas/user-secret.schema';

export interface IUserSecretRepository {
    createOrUpdate(secret: Partial<IUserSecret>): Promise<IUserSecret>;
    findByUserAndProvider(userId: string, provider: string): Promise<IUserSecret | null>;
    findAllProvidersByUserId(userId: string): Promise<string[]>;
    deleteByUserAndProvider(userId: string, provider: string): Promise<void>;
}
