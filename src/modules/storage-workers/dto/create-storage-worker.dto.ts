import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, Length } from 'class-validator';

export class CreateStorageWorkerDto {
  @ApiProperty({ example: 'worker-1', maxLength: 255, description: 'Human-readable worker name' })
  @IsString()
  @Length(1, 255)
  public name: string;

  @ApiProperty({ example: '123456:telegram-bot-token', maxLength: 255, description: 'Telegram bot token' })
  @IsString()
  @Length(1, 255)
  public token: string;

  @ApiPropertyOptional({
    example: '3f0a5d9e-2b4c-4a61-9a7f-8b1c2d3e4f50',
    description: 'Storage the worker is assigned to',
  })
  @IsOptional()
  @IsUUID()
  public storage_id?: string;
}
