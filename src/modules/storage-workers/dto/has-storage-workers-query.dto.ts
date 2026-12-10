import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class HasStorageWorkersQueryDto {
  @ApiProperty({ example: '3f0a5d9e-2b4c-4a61-9a7f-8b1c2d3e4f50', description: 'Storage id' })
  @IsUUID()
  public storage_id: string;
}
