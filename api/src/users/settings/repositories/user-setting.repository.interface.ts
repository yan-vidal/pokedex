import { IUserSettings, PartialUserSettings } from '@shared';

export interface IUserSettingRepository {
    findByUserId(userId: string): Promise<IUserSettings | null>;
    updateByUserId(userId: string, settings: PartialUserSettings): Promise<IUserSettings>;
}
