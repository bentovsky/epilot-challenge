import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma';
import { PlayerModule } from './player';
import { PriceModule } from './price';
import { GuessModule } from './guess';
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
  ],
  controllers: [],
  providers: [],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(PlayerMiddleware).forRoutes('*path');
  }
}
