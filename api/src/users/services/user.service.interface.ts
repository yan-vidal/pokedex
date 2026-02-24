import { IUser } from '../schemas/user.schema';
import { PartialUserSettings } from '@shared';

export interface IUserService {
    /**
     * Creates a new user and their initial settings.
     * settings is required.
     */
    create(name: string, password: string, settings: PartialUserSettings): Promise<IUser>;
    
    findByName(name: string): Promise<IUser | null>;
    findById(id: string): Promise<IUser | null>;
}
