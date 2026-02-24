import { Schema, Document, Types } from 'mongoose';

export interface IUserSecret {
    _id?: string;
    userId: Types.ObjectId;
    provider: string; // e.g., 'openai', 'groq', 'elevenlabs', 'gemini'
    encryptedValue: string;
    iv: string; // Initialization Vector (hex)
    authTag: string; // GCM Auth Tag (hex)
    createdAt?: Date;
    updatedAt?: Date;
}

export type IUserSecretDocument = IUserSecret & Document;

export const UserSecretSchema = new Schema({
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    provider: { type: String, required: true },
    encryptedValue: { type: String, required: true },
    iv: { type: String, required: true },
    authTag: { type: String, required: true }
}, { 
    timestamps: true 
});

// Ensure a user can only have one secret per provider
UserSecretSchema.index({ userId: 1, provider: 1 }, { unique: true });
