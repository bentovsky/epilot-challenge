import { Module } from '@nestjs/common';
import { GuessController } from './guess.controller';
import { ResolveController } from './resolve.controller';
import { GuessService } from './guess.service';
import { PriceModule } from '../price';
import { PlayerModule } from '../player';

@Module({
  imports: [PriceModule, PlayerModule],
  controllers: [GuessController, ResolveController],
  providers: [GuessService],
  exports: [GuessService],
})
export class GuessModule {}
