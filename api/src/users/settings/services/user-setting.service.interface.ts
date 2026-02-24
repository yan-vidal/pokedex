import { IUserSettings, PartialUserSettings } from '@shared';

export interface IUserSettingService {
    /**
     * Gets settings for a specific user. 
     * Returns default settings if none exist.
     */
    getUserSettings(userId: string): Promise<IUserSettings>;

    /**
     * Partially updates settings for a user.
     * Uses upsert to create if they don't exist.
     */
    updateUserSettings(userId: string, settings: PartialUserSettings): Promise<IUserSettings>;
}
