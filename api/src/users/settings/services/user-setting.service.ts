import { Injectable, Inject, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { IUserSettings, PartialUserSettings } from '@shared';
import { IUserSettingService } from './user-setting.service.interface';
import { IUserSettingRepository } from '../repositories/user-setting.repository.interface';
import { USER_SETTING_REPOSITORY_TOKEN } from '../../../common/constants/repository.constants';

@Injectable()
export class UserSettingService implements IUserSettingService {
    private readonly emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

    constructor(
        @Inject(USER_SETTING_REPOSITORY_TOKEN)
        private readonly settingRepository: IUserSettingRepository
    ) {}

    async getUserSettings(userId: string): Promise<IUserSettings> {
        const settings = await this.settingRepository.findByUserId(userId);
        if (!settings) {
            throw new NotFoundException('Settings not found for this user');
        }
        return settings;
    }

    async updateUserSettings(userId: string, settings: PartialUserSettings): Promise<IUserSettings> {
        if (settings.profile?.email !== undefined) {
            const newEmail = settings.profile.email;
            const currentSettings = await this.settingRepository.findByUserId(userId);

            // dont allow empty email if there was a previously saved email
            if (newEmail === '' && currentSettings?.profile?.email) {
                throw new BadRequestException('EMAIL CANNOT BE EMPTY');
            }

            // validate email format if email is not empty
            if (newEmail !== '' && !this.emailRegex.test(newEmail)) {
                throw new BadRequestException('INVALID EMAIL FORMAT');
            }
        }

        try {
            return await this.settingRepository.updateByUserId(userId, settings);
        } catch (error: any) {
            // capture error E11000 (Duplicate Key) MongoDB
            if (error.code === 11000 || error.message?.includes('E11000')) {
                throw new ConflictException('EMAIL ALREADY IN USE');
            }
            throw error;
        }
    }
}
