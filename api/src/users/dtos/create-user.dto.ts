import { IsString, MinLength, MaxLength, Matches, IsObject, IsNotEmptyObject } from 'class-validator';
import { PartialUserSettings } from '@shared';

export class CreateUserDto {
    @IsString()
    @MinLength(3)
    @MaxLength(11)
    @Matches(/^[a-zA-Z0-9]+$/, { message: 'Name must contain only letters and numbers' })
    name: string = '';

    @IsString()
    @MinLength(4)
    @MaxLength(11)
    @Matches(/^[a-zA-Z0-9]+$/, { message: 'Password must contain only letters and numbers' })
    password: string = '';

    @IsObject()
    @IsNotEmptyObject()
    settings!: PartialUserSettings;
}
