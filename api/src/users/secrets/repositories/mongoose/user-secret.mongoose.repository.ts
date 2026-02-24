import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { IUserSecret, IUserSecretDocument } from '../../schemas/user-secret.schema';
import { IUserSecretRepository } from '../user-secret.repository.interface';

@Injectable()
export class UserSecretMongooseRepository implements IUserSecretRepository {
    constructor(
        @InjectModel('UserSecret') private readonly secretModel: Model<IUserSecretDocument>
    ) {}

    async createOrUpdate(secret: Partial<IUserSecret>): Promise<IUserSecret> {
        const { userId, provider, ...updateData } = secret;
        
        if (!userId) {
            throw new Error('UserId is required');
        }

        const result = await this.secretModel.findOneAndUpdate(
            { userId: new Types.ObjectId(userId.toString()), provider },
            { $set: updateData },
            { new: true, upsert: true, setDefaultsOnInsert: true }
        ).exec();

        if (!result) {
            throw new Error('Failed to create or update secret');
        }

        return result.toObject();
    }

    async findByUserAndProvider(userId: string, provider: string): Promise<IUserSecret | null> {
        const secret = await this.secretModel.findOne({ 
            userId: new Types.ObjectId(userId), 
            provider 
        }).exec();

        return secret ? secret.toObject() : null;
    }

    async findAllProvidersByUserId(userId: string): Promise<string[]> {
        console.log('[UserSecretRepository] Finding providers for userId:', userId);
        return await this.secretModel
            .distinct('provider', { userId: new Types.ObjectId(userId) })
            .exec();
    }

    async deleteByUserAndProvider(userId: string, provider: string): Promise<void> {
        await this.secretModel.deleteOne({ 
            userId: new Types.ObjectId(userId), 
            provider 
        }).exec();
    }
}
