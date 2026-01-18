import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { PlayerController } from './player.controller';
import { PlayerService } from './player.service';

type MockPlayerService = {
  findById: jest.Mock;
};

describe('PlayerController', () => {
  let controller: PlayerController;
  let playerService: MockPlayerService;

  const mockPlayerId = '123e4567-e89b-12d3-a456-426614174000';
  const mockPlayer = {
    id: mockPlayerId,
    score: 5,
    createdAt: new Date('2024-01-15T12:00:00Z'),
  };

  beforeEach(async () => {
    const mockService: MockPlayerService = {
      findById: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PlayerController],
      providers: [{ provide: PlayerService, useValue: mockService }],
    }).compile();

    controller = module.get<PlayerController>(PlayerController);
    playerService = module.get(PlayerService);
  });

  describe('GET /player', () => {
    it('should return player when found', async () => {
      playerService.findById.mockResolvedValue(mockPlayer);

      const result = await controller.getPlayer(mockPlayerId);

      expect(playerService.findById).toHaveBeenCalledWith(mockPlayerId);
      expect(result).toEqual({
        id: mockPlayerId,
        score: 5,
        createdAt: mockPlayer.createdAt,
      });
    });

    it('should throw NotFoundException when player not found', async () => {
      playerService.findById.mockResolvedValue(null);

      await expect(controller.getPlayer(mockPlayerId)).rejects.toThrow(
        NotFoundException,
      );
      await expect(controller.getPlayer(mockPlayerId)).rejects.toThrow(
        'Player not found',
      );
    });

    it('should return player with zero score', async () => {
      const newPlayer = { ...mockPlayer, score: 0 };
      playerService.findById.mockResolvedValue(newPlayer);

      const result = await controller.getPlayer(mockPlayerId);

      expect(result.score).toBe(0);
    });

    it('should return player with negative score', async () => {
      const losingPlayer = { ...mockPlayer, score: -3 };
      playerService.findById.mockResolvedValue(losingPlayer);

      const result = await controller.getPlayer(mockPlayerId);

      expect(result.score).toBe(-3);
    });

    it('should propagate service errors', async () => {
      playerService.findById.mockRejectedValue(new Error('DB error'));

      await expect(controller.getPlayer(mockPlayerId)).rejects.toThrow(
        'DB error',
      );
    });

    it('should return createdAt date', async () => {
      playerService.findById.mockResolvedValue(mockPlayer);

      const result = await controller.getPlayer(mockPlayerId);

      expect(result.createdAt).toBe(mockPlayer.createdAt);
    });
  });
});
