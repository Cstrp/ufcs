import { ApiProperty } from '@nestjs/swagger';

import { StorageWithInfoResponse } from './storage-with-info-response.type';

export class StoragesListResponse {
  @ApiProperty({ type: [StorageWithInfoResponse], description: 'All storages' })
  public storages: StorageWithInfoResponse[];
}
