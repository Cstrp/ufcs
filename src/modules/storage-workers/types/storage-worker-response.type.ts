import { ApiProperty } from '@nestjs/swagger';

export class StorageWorkerResponse {
  @ApiProperty({ example: '3f0a5d9e-2b4c-4a61-9a7f-8b1c2d3e4f50', description: 'Worker identifier' })
  public id: string;

  @ApiProperty({ example: 'worker-1', description: 'Human-readable worker name' })
  public name: string;

  @ApiProperty({ example: '123456:telegram-bot-token', description: 'Telegram bot token' })
  public token: string;

  @ApiProperty({
    example: '3f0a5d9e-2b4c-4a61-9a7f-8b1c2d3e4f50',
    nullable: true,
    description: 'Assigned storage identifier, or null when the worker is unassigned',
  })
  public storage_id: string | null;
}
