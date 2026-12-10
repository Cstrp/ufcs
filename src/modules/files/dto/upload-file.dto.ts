import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class UploadFileDto {
  @ApiProperty({ example: 'docs', description: 'Target folder path, or an empty string for the storage root' })
  @IsString()
  public path: string;
}
