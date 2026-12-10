import { ApiOkResponse, ApiOperation, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';

import { HealthResponse } from './types/health-response.type';
import { PrismaService } from '../../database/prisma.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  public constructor(private readonly prismaService: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Report service and database health' })
  @ApiOkResponse({ type: HealthResponse, description: 'Service and database are healthy' })
  @ApiServiceUnavailableResponse({ type: HealthResponse, description: 'Service or database is down' })
  public async check(): Promise<HealthResponse> {
    try {
      await this.prismaService.$queryRaw`SELECT 1`;

      return { status: 'ok', database: 'up' };
    } catch {
      throw new ServiceUnavailableException({
        status: 'error',
        database: 'down',
      });
    }
  }
}
