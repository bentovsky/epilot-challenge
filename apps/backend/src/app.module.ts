import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma';
import { PlayerModule } from './player';
import { PriceModule } from './price';
import { GuessModule } from './guess';
import { HealthModule } from './health';
import { PlayerMiddleware } from './common';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    PlayerModule,
    PriceModule,
    GuessModule,
    HealthModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer
      .apply(PlayerMiddleware)
      .exclude('health')
      .forRoutes('*path');
  }
}
