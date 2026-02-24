import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UserSecretSchema } from './schemas/user-secret.schema';
import { UserSecretService } from './services/user-secret.service';
import { SecretsController } from './controllers/secrets.controller';
import { UserSecretMongooseRepository } from './repositories/mongoose/user-secret.mongoose.repository';
import { NodeCryptoEncryptionService } from '../../common/encryption/node-crypto-encryption.service';
import { 
    USER_SECRET_REPOSITORY_TOKEN, 
    USER_SECRET_SERVICE_TOKEN, 
    ENCRYPTION_SERVICE_TOKEN 
} from '../../common/constants/repository.constants';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: 'UserSecret', schema: UserSecretSchema }
        ])
    ],
    controllers: [SecretsController],
    providers: [
        UserSecretService,
        {
            provide: USER_SECRET_REPOSITORY_TOKEN,
            useClass: UserSecretMongooseRepository,
        },
        {
            provide: USER_SECRET_SERVICE_TOKEN,
            useClass: UserSecretService,
        },
        {
            provide: ENCRYPTION_SERVICE_TOKEN,
            useClass: NodeCryptoEncryptionService,
        }
    ],
    exports: [USER_SECRET_SERVICE_TOKEN]
})
export class SecretsModule {}
