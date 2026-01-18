import { Controller, Post } from '@nestjs/common';
import { GuessService } from './guess.service';
import { toResolvedGuessResponse } from './guess.mapper';
import { RESOLUTION_DELAY_MS } from './constants';
import { PlayerId } from '../common/decorators/player-id.decorator';

@Controller('resolve')
export class ResolveController {
  constructor(private readonly guessService: GuessService) {}

  @Post()
  async resolveGuess(@PlayerId() playerId: string) {
    const guess = await this.guessService.resolveGuess(playerId);

    if (!guess) {
      return { resolved: false, message: 'No active guess to resolve' };
    }

    if (!guess.resolvedAt) {
      const elapsed = Date.now() - guess.guessedAt.getTime();
      const remaining = Math.max(0, RESOLUTION_DELAY_MS - elapsed);

      return {
        resolved: false,
        message: 'Guess not yet resolvable',
        remainingMs: remaining,
        guessedAt: guess.guessedAt.toISOString(),
      };
    }

    return { resolved: true, ...toResolvedGuessResponse(guess) };
  }
}
