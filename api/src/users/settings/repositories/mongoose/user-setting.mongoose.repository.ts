import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { IUserSettings, PartialUserSettings } from '@shared';
import { IUserSettingDocument } from '../../schemas/user-setting.schema';
import { IUserSettingRepository } from '../user-setting.repository.interface';

@Injectable()
export class UserSettingMongooseRepository implements IUserSettingRepository {
    constructor(
        @InjectModel('UserSetting') private readonly settingModel: Model<IUserSettingDocument>
    ) {}

    async findByUserId(userId: string): Promise<IUserSettings | null> {
        const result = await this.settingModel.findOne({ userId: new Types.ObjectId(userId) }).lean().exec();
        if (!result) return null;
        
        // Destructure to remove MongoDB specific fields
        const { _id, userId: uid, __v, createdAt, updatedAt, ...settings } = result as any;
        return settings as IUserSettings;
    }

    async updateByUserId(userId: string, settings: PartialUserSettings): Promise<IUserSettings> {
        const updateData: any = {};
        
        // Flatten nested partial objects for Mongoose $set
        if (settings.audio) {
            if (settings.audio.uiVolume !== undefined) updateData['audio.uiVolume'] = settings.audio.uiVolume;
            if (settings.audio.criesVolume !== undefined) updateData['audio.criesVolume'] = settings.audio.criesVolume;
        }
        if (settings.image) {
            if (settings.image.crtEnabled !== undefined) updateData['image.crtEnabled'] = settings.image.crtEnabled;
            if (settings.image.screenMode !== undefined) updateData['image.screenMode'] = settings.image.screenMode;
            if (settings.image.pokedexTheme !== undefined) updateData['image.pokedexTheme'] = settings.image.pokedexTheme;
        }
        if (settings.ia) {
            if (settings.ia.selectedMode !== undefined) updateData['ia.selectedMode'] = settings.ia.selectedMode;
            if (settings.ia.selectedProvider !== undefined) updateData['ia.selectedProvider'] = settings.ia.selectedProvider;
        }
        if (settings.profile) {
            if (settings.profile.email !== undefined) updateData['profile.email'] = settings.profile.email;
            if (settings.profile.avatarUrl !== undefined) updateData['profile.avatarUrl'] = settings.profile.avatarUrl;
        }

        const result = await this.settingModel.findOneAndUpdate(
            { userId: new Types.ObjectId(userId) },
            { $set: updateData },
            { new: true, upsert: true, setDefaultsOnInsert: true }
        ).lean().exec();

        const { _id, userId: uid, __v, createdAt, updatedAt, ...finalSettings } = result as any;
        return finalSettings as IUserSettings;
    }
}
