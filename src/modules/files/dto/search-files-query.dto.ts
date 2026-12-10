import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class SearchFilesQueryDto {
  @ApiPropertyOptional({ example: 'report', description: 'Case-insensitive path fragment to search for' })
  @IsOptional()
  @IsString()
  public search_path?: string;
}
