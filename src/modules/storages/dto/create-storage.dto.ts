import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsString, Length } from 'class-validator';

export class CreateStorageDto {
  @ApiProperty({ example: 'Personal storage', maxLength: 255, description: 'Storage name' })
  @IsString()
  @Length(1, 255)
  public name: string;

  @ApiProperty({ example: -1001234567890, description: 'Telegram chat id used to store file chunks' })
  @Type(() => Number)
  @IsInt()
  public chat_id: number;
}
