import { ApiProperty } from '@nestjs/swagger';

export class HealthResponse {
  @ApiProperty({ example: 'ok', enum: ['ok', 'error'], description: 'Overall service status' })
  public status: 'ok' | 'error';

  @ApiProperty({ example: 'up', enum: ['up', 'down'], description: 'Database connectivity' })
  public database: 'up' | 'down';
}
