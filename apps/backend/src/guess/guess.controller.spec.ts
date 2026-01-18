import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { GuessController } from './guess.controller';
import { GuessService } from './guess.service';

type MockGuessService = {
  createGuess: jest.Mock;
  getActiveGuess: jest.Mock;
};

describe('GuessController', () => {
  let controller: GuessController;
  let guessService: MockGuessService;

  const mockPlayerId = '123e4567-e89b-12d3-a456-426614174000';
  const mockGuessId = '223e4567-e89b-12d3-a456-426614174001';
  const mockPrice = 50000.12345678;

  const createMockGuess = (overrides = {}) => ({
    id: mockGuessId,
    playerId: mockPlayerId,
    direction: 'up' as const,
    priceAtGuess: new Prisma.Decimal(mockPrice),
    guessedAt: new Date('2024-01-15T12:00:00Z'),
    resolvedAt: null,
    resolvedPrice: null,
    result: null,
    ...overrides,
  });

  beforeEach(async () => {
    const mockService: MockGuessService = {
      createGuess: jest.fn(),
      getActiveGuess: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [GuessController],
      providers: [{ provide: GuessService, useValue: mockService }],
    }).compile();

    controller = module.get<GuessController>(GuessController);
    guessService = module.get(GuessService);
  });

  describe('POST /guess (createGuess)', () => {
    it('should create guess and return response DTO', async () => {
      const mockGuess = createMockGuess();
      guessService.createGuess.mockResolvedValue(mockGuess);

      const result = await controller.createGuess(mockPlayerId, {
        direction: 'up',
      });

      expect(guessService.createGuess).toHaveBeenCalledWith(mockPlayerId, 'up');
      expect(result).toEqual({
        id: mockGuessId,
        direction: 'up',
        priceAtGuess: mockPrice,
        guessedAt: '2024-01-15T12:00:00.000Z',
      });
    });

    it('should handle down direction', async () => {
      const mockGuess = createMockGuess({ direction: 'down' });
      guessService.createGuess.mockResolvedValue(mockGuess);

      const result = await controller.createGuess(mockPlayerId, {
        direction: 'down',
      });

      expect(guessService.createGuess).toHaveBeenCalledWith(
        mockPlayerId,
        'down',
      );
      expect(result.direction).toBe('down');
    });

    it('should propagate service errors', async () => {
      guessService.createGuess.mockRejectedValue(new Error('Service error'));

      await expect(
        controller.createGuess(mockPlayerId, { direction: 'up' }),
      ).rejects.toThrow('Service error');
    });
  });

  describe('GET /guess (getActiveGuess)', () => {
    it('should return active: false when no active guess', async () => {
      guessService.getActiveGuess.mockResolvedValue(null);

      const result = await controller.getActiveGuess(mockPlayerId);

      expect(guessService.getActiveGuess).toHaveBeenCalledWith(mockPlayerId);
      expect(result).toEqual({ active: false });
    });

    it('should return active guess with response DTO', async () => {
      const mockGuess = createMockGuess();
      guessService.getActiveGuess.mockResolvedValue(mockGuess);

      const result = await controller.getActiveGuess(mockPlayerId);

      expect(result).toEqual({
        active: true,
        id: mockGuessId,
        direction: 'up',
        priceAtGuess: mockPrice,
        guessedAt: '2024-01-15T12:00:00.000Z',
      });
    });

    it('should propagate service errors', async () => {
      guessService.getActiveGuess.mockRejectedValue(new Error('DB error'));

      await expect(controller.getActiveGuess(mockPlayerId)).rejects.toThrow(
        'DB error',
      );
    });
  });
});
