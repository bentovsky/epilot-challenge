import { Controller, Get, Post, Body } from '@nestjs/common';
import { GuessService } from './guess.service';
import { CreateGuessDto } from './dto';
import { toGuessResponse } from './guess.mapper';
import { PlayerId } from '../common/decorators/player-id.decorator';

@Controller('guess')
export class GuessController {
  constructor(private readonly guessService: GuessService) {}

  @Post()
  async createGuess(
    @PlayerId() playerId: string,
    @Body() createGuessDto: CreateGuessDto,
  ) {
    const guess = await this.guessService.createGuess(
      playerId,
      createGuessDto.direction,
    );
    return toGuessResponse(guess);
  }

  @Get()
  async getActiveGuess(@PlayerId() playerId: string) {
    const guess = await this.guessService.getActiveGuess(playerId);

    if (!guess) {
      return { active: false };
    }

    return { active: true, ...toGuessResponse(guess) };
  }
}
