import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma';
import { PriceService } from '../price/price.service';

interface HealthCheckResult {
  database: boolean;
  priceService: boolean;
}

@Injectable()
export class HealthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly priceService: PriceService,
  ) {}

  async check(): Promise<HealthCheckResult> {
    const [database, priceService] = await Promise.all([
      this.checkDatabase(),
      this.checkPriceService(),
    ]);

    return { database, priceService };
  }

  private async checkDatabase(): Promise<boolean> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }

  private async checkPriceService(): Promise<boolean> {
    return this.priceService.isReady();
  }
}
