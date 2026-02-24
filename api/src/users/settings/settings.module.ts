import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UserSettingSchema } from './schemas/user-setting.schema';
import { UserSettingService } from './services/user-setting.service';
import { UserSettingsController } from './controllers/user-setting.controller';
import { UserSettingMongooseRepository } from './repositories/mongoose/user-setting.mongoose.repository';
import { 
    USER_SETTING_REPOSITORY_TOKEN, 
    USER_SETTING_SERVICE_TOKEN 
} from '../../common/constants/repository.constants';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: 'UserSetting', schema: UserSettingSchema }
        ])
    ],
    controllers: [UserSettingsController],
    providers: [
        UserSettingService,
        {
            provide: USER_SETTING_REPOSITORY_TOKEN,
            useClass: UserSettingMongooseRepository,
        },
        {
            provide: USER_SETTING_SERVICE_TOKEN,
            useClass: UserSettingService,
        }
    ],
    exports: [USER_SETTING_SERVICE_TOKEN]
})
export class SettingsModule {}
