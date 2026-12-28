import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { CREDENTIAL_MAX_LENGTH } from '../constants/sessions.constants.js';

export class OpenSessionDto {
  @ApiProperty({ example: 'demo' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(CREDENTIAL_MAX_LENGTH)
  username!: string;

  @ApiProperty({ format: 'password' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(CREDENTIAL_MAX_LENGTH)
  password!: string;
}
