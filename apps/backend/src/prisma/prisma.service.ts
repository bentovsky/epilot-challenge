import 'dotenv/config';
import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool, PoolConfig } from 'pg';

/**
 * Get SSL configuration based on environment.
 * - Production: Uses SSL with certificate validation (can be disabled via DATABASE_SSL_REJECT_UNAUTHORIZED=false)
 * - Development: No SSL by default
 */
function getSslConfig(): PoolConfig['ssl'] {
  if (process.env.NODE_ENV !== 'production') {
    return undefined;
  }

  // Allow explicit override for managed databases that handle SSL internally
  const rejectUnauthorized =
    process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false';

  return {
    rejectUnauthorized,
    // If a CA certificate is provided, use it for validation
    ca: process.env.DATABASE_CA_CERT,
  };
}

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);
  private readonly pool: Pool;

  constructor() {
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: getSslConfig(),
    });

    const adapter = new PrismaPg(pool);
    super({ adapter });

    this.pool = pool;
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    this.logger.log('Database connected');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
    await this.pool.end();
    this.logger.log('Database connections closed');
  }
}
