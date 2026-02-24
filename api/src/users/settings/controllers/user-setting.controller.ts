import { Controller, Get, Patch, Body, Inject, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '../../../auth/guards/auth.guard';
import { IUserSettingService } from '../services/user-setting.service.interface';
import { USER_SETTING_SERVICE_TOKEN } from '../../../common/constants/repository.constants';
import { PartialUserSettings, IUserSettings } from '@shared';

@Controller('settings')
@UseGuards(AuthGuard)
export class UserSettingsController {
    constructor(
        @Inject(USER_SETTING_SERVICE_TOKEN)
        private readonly settingService: IUserSettingService
    ) {}

    @Get()
    async getSettings(@Request() req: { user: { sub: string } }): Promise<IUserSettings> {
        return await this.settingService.getUserSettings(req.user.sub);
    }

    @Patch()
    async updateSettings(
        @Body() settings: PartialUserSettings,
        @Request() req: { user: { sub: string } }
    ): Promise<IUserSettings> {
        return await this.settingService.updateUserSettings(req.user.sub, settings);
    }
}
