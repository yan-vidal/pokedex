import { Controller, Post, Get, Delete, Body, Param, Inject, UseGuards, Request, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthGuard } from '../../../auth/guards/auth.guard';
import { IUserSecretService } from '../services/user-secret.service.interface';
import { USER_SECRET_SERVICE_TOKEN } from '../../../common/constants/repository.constants';
import { SaveSecretDto } from '../dtos/save-secret.dto';
import { AISecretProvider, ISecretActionResponse, IUserSecretsResponse } from '@shared';

@Controller('secrets')
@UseGuards(AuthGuard)
export class SecretsController {
    constructor(
        @Inject(USER_SECRET_SERVICE_TOKEN)
        private readonly secretService: IUserSecretService
    ) {}

    @Post()
    @HttpCode(HttpStatus.OK)
    async save(@Body() saveSecretDto: SaveSecretDto, @Request() req: { user: { sub: string } }): Promise<ISecretActionResponse> {
        await this.secretService.saveSecret(
            req.user.sub, 
            saveSecretDto.provider, 
            saveSecretDto.value
        );
        return { message: `${saveSecretDto.provider} key configured successfully` };
    }

    @Get()
    async list(@Request() req: { user: { sub: string } }): Promise<IUserSecretsResponse> {
        const providers = await this.secretService.getProviders(req.user.sub);
        // Cast names to shared type
        return { configuredProviders: providers as AISecretProvider[] };
    }

    @Delete(':provider')
    async remove(@Param('provider') provider: AISecretProvider, @Request() req: { user: { sub: string } }): Promise<ISecretActionResponse> {
        await this.secretService.deleteSecret(req.user.sub, provider);
        return { message: `${provider} key removed successfully` };
    }
}
