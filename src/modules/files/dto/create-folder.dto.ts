import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class CreateFolderDto {
  @ApiProperty({ example: 'docs', description: 'Parent folder path, or an empty string for the storage root' })
  @IsString()
  public path: string;

  @ApiProperty({ example: 'reports', description: 'New folder name' })
  @IsString()
  public folder_name: string;
}
