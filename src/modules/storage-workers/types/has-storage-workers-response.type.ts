import { ApiProperty } from '@nestjs/swagger';

export class HasStorageWorkersResponse {
  @ApiProperty({ example: true, description: 'Whether the storage has at least one worker' })
  public has: boolean;
}
