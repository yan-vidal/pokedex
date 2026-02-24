import { Schema, Document, Types } from 'mongoose';
import { IUserSettings } from '@shared';

export type IUserSettingDocument = IUserSettings & { userId: Types.ObjectId } & Document;

export const UserSettingSchema = new Schema({
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    audio: {
        uiVolume: { type: Number, default: 0.5 },
        criesVolume: { type: Number, default: 0.5 }
    },
    image: {
        crtEnabled: { type: Boolean, default: true },
        screenMode: { type: String, enum: ['dark', 'retro'], default: 'retro' },
        pokedexTheme: { type: String, enum: ['red', 'yellow', 'green'], default: 'red' }
    },
    ia: {
        selectedMode: { type: String, enum: ['audio', 'live'], default: 'audio' },
        selectedProvider: { type: String, default: 'local' }
    },
    profile: {
        email: { type: String, default: '', unique: true, sparse: true },
        avatarUrl: { type: String, default: '' }
    }
}, { 
    timestamps: true 
});
