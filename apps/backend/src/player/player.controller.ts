import { Controller, Get, NotFoundException } from '@nestjs/common';
import { PlayerService } from './player.service';
import { PlayerId } from '../common/decorators/player-id.decorator';

interface PlayerResponseDto {
  id: string;
  score: number;
  createdAt: Date;
}

@Controller('player')
export class PlayerController {
  constructor(private readonly playerService: PlayerService) {}

  @Get()
  async getPlayer(@PlayerId() playerId: string): Promise<PlayerResponseDto> {
    const player = await this.playerService.findById(playerId);

    if (!player) {
      throw new NotFoundException('Player not found');
    }

    return {
      id: player.id,
      score: player.score,
      createdAt: player.createdAt,
    };
  }
}
