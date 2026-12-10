import { ApiProperty } from '@nestjs/swagger';

export class StorageResponse {
  @ApiProperty({ example: '3f0a5d9e-2b4c-4a61-9a7f-8b1c2d3e4f50', description: 'Storage identifier' })
  public id: string;

  @ApiProperty({ example: 'Personal storage', description: 'Storage name' })
  public name: string;

  @ApiProperty({ example: -1001234567890, description: 'Telegram chat id used to store file chunks' })
  public chat_id: number;
}
