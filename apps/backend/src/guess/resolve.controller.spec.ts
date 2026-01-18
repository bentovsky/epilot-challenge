import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { ResolveController } from './resolve.controller';
import { GuessService } from './guess.service';
import { RESOLUTION_DELAY_MS } from './constants';

type MockGuessService = {
  resolveGuess: jest.Mock;
};

describe('ResolveController', () => {
  let controller: ResolveController;
  let guessService: MockGuessService;

  const mockPlayerId = '123e4567-e89b-12d3-a456-426614174000';
  const mockGuessId = '223e4567-e89b-12d3-a456-426614174001';
  const mockPrice = 50000.12;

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
      resolveGuess: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ResolveController],
      providers: [{ provide: GuessService, useValue: mockService }],
    }).compile();

    controller = module.get<ResolveController>(ResolveController);
    guessService = module.get(GuessService);
  });

  describe('POST /resolve', () => {
    it('should return resolved: false with message when no active guess', async () => {
      guessService.resolveGuess.mockResolvedValue(null);

      const result = await controller.resolveGuess(mockPlayerId);

      expect(result).toEqual({
        resolved: false,
        message: 'No active guess to resolve',
      });
    });

    it('should return resolved: false with remaining time when guess not yet resolvable', async () => {
      const now = Date.now();
      const guessedAt = new Date(now - 30000); // 30 seconds ago
      const mockGuess = createMockGuess({ guessedAt, resolvedAt: null });
      guessService.resolveGuess.mockResolvedValue(mockGuess);

      const result = await controller.resolveGuess(mockPlayerId);

      expect(result.resolved).toBe(false);
      expect(result.message).toBe('Guess not yet resolvable');
      expect(result.remainingMs).toBeDefined();
      expect(result.remainingMs).toBeGreaterThan(0);
      expect(result.remainingMs).toBeLessThanOrEqual(RESOLUTION_DELAY_MS);
      expect(result.guessedAt).toBe(guessedAt.toISOString());
    });

    it('should return resolved: true with result when guess is resolved', async () => {
      const guessedAt = new Date('2024-01-15T12:00:00Z');
      const resolvedAt = new Date('2024-01-15T12:01:30Z');
      const resolvedPrice = 50100.0;

      const mockGuess = createMockGuess({
        guessedAt,
        resolvedAt,
        resolvedPrice: new Prisma.Decimal(resolvedPrice),
        result: 'win',
      });
      guessService.resolveGuess.mockResolvedValue(mockGuess);

      const result = await controller.resolveGuess(mockPlayerId);

      expect(result).toEqual({
        resolved: true,
        id: mockGuessId,
        direction: 'up',
        priceAtGuess: mockPrice,
        guessedAt: guessedAt.toISOString(),
        resolvedPrice,
        result: 'win',
        resolvedAt: resolvedAt.toISOString(),
      });
    });

    it('should return lose result when price went opposite direction', async () => {
      const guessedAt = new Date('2024-01-15T12:00:00Z');
      const resolvedAt = new Date('2024-01-15T12:01:30Z');
      const resolvedPrice = 49900.0;

      const mockGuess = createMockGuess({
        direction: 'up',
        guessedAt,
        resolvedAt,
        resolvedPrice: new Prisma.Decimal(resolvedPrice),
        result: 'lose',
      });
      guessService.resolveGuess.mockResolvedValue(mockGuess);

      const result = await controller.resolveGuess(mockPlayerId);

      expect(result.resolved).toBe(true);
      // Type narrowing: after confirming resolved is true, result should have 'result' property
      expect('result' in result && result.result).toBe('lose');
    });

    it('should calculate remaining time correctly', async () => {
      // Freeze time for predictable test
      const now = Date.now();
      jest.spyOn(Date, 'now').mockReturnValue(now);

      const elapsedMs = 45000; // 45 seconds elapsed
      const guessedAt = new Date(now - elapsedMs);
      const mockGuess = createMockGuess({ guessedAt, resolvedAt: null });
      guessService.resolveGuess.mockResolvedValue(mockGuess);

      const result = await controller.resolveGuess(mockPlayerId);

      const expectedRemaining = RESOLUTION_DELAY_MS - elapsedMs;
      expect(result.remainingMs).toBe(expectedRemaining);

      jest.restoreAllMocks();
    });

    it('should return 0 remaining time when time has passed but not resolved (price unchanged)', async () => {
      const now = Date.now();
      jest.spyOn(Date, 'now').mockReturnValue(now);

      const elapsedMs = 120000; // 2 minutes elapsed
      const guessedAt = new Date(now - elapsedMs);
      const mockGuess = createMockGuess({ guessedAt, resolvedAt: null });
      guessService.resolveGuess.mockResolvedValue(mockGuess);

      const result = await controller.resolveGuess(mockPlayerId);

      expect(result.remainingMs).toBe(0);

      jest.restoreAllMocks();
    });

    it('should propagate service errors', async () => {
      guessService.resolveGuess.mockRejectedValue(new Error('Service error'));

      await expect(controller.resolveGuess(mockPlayerId)).rejects.toThrow(
        'Service error',
      );
    });
  });
});
