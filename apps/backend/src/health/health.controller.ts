import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service';

interface HealthResponseDto {
  status: 'ok' | 'degraded';
  database: boolean;
  priceService: boolean;
  timestamp: string;
}

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  async getHealth(): Promise<HealthResponseDto> {
    const { database, priceService } = await this.healthService.check();
    const allHealthy = database && priceService;

    return {
      status: allHealthy ? 'ok' : 'degraded',
      database,
      priceService,
      timestamp: new Date().toISOString(),
    };
  }
}
