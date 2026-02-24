import { Injectable, Inject } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { IUserRepository } from '../repositories/user.repository.interface';
import { 
    USER_REPOSITORY_TOKEN, 
    USER_SETTING_SERVICE_TOKEN 
} from '../../common/constants/repository.constants';
import { IUser } from '../schemas/user.schema';
import { IUserService } from './user.service.interface';
import { IUserSettingService } from '../settings/services/user-setting.service.interface';
import { PartialUserSettings } from '@shared';

@Injectable()
export class UserService implements IUserService {
    constructor(
        @Inject(USER_REPOSITORY_TOKEN)
        private readonly userRepository: IUserRepository,
        @Inject(USER_SETTING_SERVICE_TOKEN)
        private readonly userSettingService: IUserSettingService
    ) {}

    private normalize(value: string): string {
        return value.toLowerCase();
    }

    async create(name: string, password: string, settings: PartialUserSettings): Promise<IUser> {
        const normalizedName = this.normalize(name);
        const normalizedPassword = this.normalize(password);
        
        const hashedPassword = await bcrypt.hash(normalizedPassword, 10);
        
        const user = await this.userRepository.create({
            name: normalizedName,
            password: hashedPassword
        });

        if (!user._id) {
            throw new Error('User creation failed: ID not generated');
        }

        // Initialize user settings
        await this.userSettingService.updateUserSettings(user._id.toString(), settings);
        
        return user;
    }

    async findByName(name: string): Promise<IUser | null> {
        return await this.userRepository.findByName(this.normalize(name));
    }

    async findById(id: string): Promise<IUser | null> {
        return await this.userRepository.findById(id);
    }
}
