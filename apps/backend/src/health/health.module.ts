import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';
import { PriceModule } from '../price';

@Module({
  imports: [PriceModule],
  controllers: [HealthController],
  providers: [HealthService],
})
export class HealthModule {}
