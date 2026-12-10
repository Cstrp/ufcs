import { ApiProperty } from '@nestjs/swagger';

import { StorageResponse } from './storage-response.type';

export class StorageWithInfoResponse extends StorageResponse {
  @ApiProperty({ example: 42, description: 'Number of files in the storage' })
  public files_amount: number;

  @ApiProperty({ example: 1_048_576, description: 'Total size of stored files in bytes' })
  public size: number;
}
