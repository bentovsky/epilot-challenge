import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { GuessService } from './guess.service';
import { PrismaService } from '../prisma';
import { PriceService } from '../price';
import { PlayerService } from '../player';

// Mock types for testing
type MockPrismaService = {
  guess: {
    create: jest.Mock;
    findFirst: jest.Mock;
    update: jest.Mock;
  };
  player: {
    update: jest.Mock;
  };
  $transaction: jest.Mock;
  $queryRaw: jest.Mock;
};

type MockPriceService = {
  isReady: jest.Mock;
  getPrice: jest.Mock;
};

describe('GuessService', () => {
  let service: GuessService;
  let prismaService: MockPrismaService;
  let priceService: MockPriceService;

  const mockPlayerId = '123e4567-e89b-12d3-a456-426614174000';
  const mockGuessId = '223e4567-e89b-12d3-a456-426614174001';
  const mockPrice = 50000.12345678;

  const createMockGuess = (overrides = {}) => ({
    id: mockGuessId,
    playerId: mockPlayerId,
    direction: 'up' as const,
    priceAtGuess: new Prisma.Decimal(mockPrice),
    guessedAt: new Date(),
    resolvedAt: null,
    resolvedPrice: null,
    result: null,
    ...overrides,
  });

  beforeEach(async () => {
    const mockPrisma = {
      guess: {
        create: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
      },
      player: {
        update: jest.fn(),
      },
      $transaction: jest.fn(),
      $queryRaw: jest.fn(),
    };

    const mockPriceService = {
      isReady: jest.fn(),
      getPrice: jest.fn(),
    };

    const mockPlayerService = {};

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GuessService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: PriceService, useValue: mockPriceService },
        { provide: PlayerService, useValue: mockPlayerService },
      ],
    }).compile();

    service = module.get<GuessService>(GuessService);
    prismaService = module.get(PrismaService);
    priceService = module.get(PriceService);
  });

  describe('createGuess', () => {
    it('should reject guess when price service is not ready', async () => {
      priceService.isReady.mockReturnValue(false);

      await expect(service.createGuess(mockPlayerId, 'up')).rejects.toThrow(
        ServiceUnavailableException,
      );
      await expect(service.createGuess(mockPlayerId, 'up')).rejects.toThrow(
        'Price data not yet available',
      );
    });

    it('should reject second guess while one is pending', async () => {
      priceService.isReady.mockReturnValue(true);
      priceService.getPrice.mockReturnValue({
        price: mockPrice,
        updatedAt: new Date(),
        isReady: true,
      });
      prismaService.guess.findFirst.mockResolvedValue(createMockGuess());

      await expect(service.createGuess(mockPlayerId, 'up')).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.createGuess(mockPlayerId, 'up')).rejects.toThrow(
        'You already have an active guess',
      );
    });

    it('should create guess when no active guess exists', async () => {
      const expectedGuess = createMockGuess();
      priceService.isReady.mockReturnValue(true);
      priceService.getPrice.mockReturnValue({
        price: mockPrice,
        updatedAt: new Date(),
        isReady: true,
      });
      prismaService.guess.findFirst.mockResolvedValue(null);
      prismaService.guess.create.mockResolvedValue(expectedGuess);

      const result = await service.createGuess(mockPlayerId, 'up');

      expect(result).toEqual(expectedGuess);
      expect(prismaService.guess.create).toHaveBeenCalledWith({
        data: {
          playerId: mockPlayerId,
          direction: 'up',
          priceAtGuess: expect.any(Prisma.Decimal),
        },
      });
    });

    it('should allow new guess after previous is resolved', async () => {
      const newGuess = createMockGuess({ id: 'new-guess-id' });

      priceService.isReady.mockReturnValue(true);
      priceService.getPrice.mockReturnValue({
        price: mockPrice,
        updatedAt: new Date(),
        isReady: true,
      });
      // findFirst returns null because we query for resolvedAt: null
      prismaService.guess.findFirst.mockResolvedValue(null);
      prismaService.guess.create.mockResolvedValue(newGuess);

      const result = await service.createGuess(mockPlayerId, 'down');

      expect(result).toEqual(newGuess);
      expect(prismaService.guess.create).toHaveBeenCalled();
    });

    it('should handle database EXCLUDE constraint violation (race condition)', async () => {
      priceService.isReady.mockReturnValue(true);
      priceService.getPrice.mockReturnValue({
        price: mockPrice,
        updatedAt: new Date(),
        isReady: true,
      });
      prismaService.guess.findFirst.mockResolvedValue(null);

      // Simulate EXCLUDE constraint violation (PostgreSQL error code 23P01)
      const constraintError = new Prisma.PrismaClientKnownRequestError(
        'Exclusion constraint one_pending_guess_per_player violated',
        { code: '23P01', clientVersion: '5.0.0' },
      );
      prismaService.guess.create.mockRejectedValue(constraintError);

      await expect(service.createGuess(mockPlayerId, 'up')).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.createGuess(mockPlayerId, 'up')).rejects.toThrow(
        'You already have an active guess',
      );
    });

    it('should rethrow non-constraint errors', async () => {
      priceService.isReady.mockReturnValue(true);
      priceService.getPrice.mockReturnValue({
        price: mockPrice,
        updatedAt: new Date(),
        isReady: true,
      });
      prismaService.guess.findFirst.mockResolvedValue(null);

      const genericError = new Error('Database connection failed');
      prismaService.guess.create.mockRejectedValue(genericError);

      await expect(service.createGuess(mockPlayerId, 'up')).rejects.toThrow(
        'Database connection failed',
      );
    });

    it('should reject when price is invalid (zero)', async () => {
      priceService.isReady.mockReturnValue(true);
      priceService.getPrice.mockReturnValue({
        price: 0,
        updatedAt: new Date(),
        isReady: true,
      });
      prismaService.guess.findFirst.mockResolvedValue(null);

      await expect(service.createGuess(mockPlayerId, 'up')).rejects.toThrow(
        ServiceUnavailableException,
      );
      await expect(service.createGuess(mockPlayerId, 'up')).rejects.toThrow(
        'Invalid price data',
      );
    });
  });

  describe('getActiveGuess', () => {
    it('should return null when no active guess exists', async () => {
      prismaService.guess.findFirst.mockResolvedValue(null);

      const result = await service.getActiveGuess(mockPlayerId);

      expect(result).toBeNull();
      expect(prismaService.guess.findFirst).toHaveBeenCalledWith({
        where: {
          playerId: mockPlayerId,
          resolvedAt: null,
        },
        orderBy: {
          guessedAt: 'desc',
        },
      });
    });

    it('should return active guess when one exists', async () => {
      const activeGuess = createMockGuess();
      prismaService.guess.findFirst.mockResolvedValue(activeGuess);

      const result = await service.getActiveGuess(mockPlayerId);

      expect(result).toEqual(activeGuess);
    });
  });

  describe('resolveGuess', () => {
    it('should return null when price is invalid', async () => {
      priceService.getPrice.mockReturnValue({
        price: 0,
        updatedAt: new Date(),
        isReady: false,
      });

      const result = await service.resolveGuess(mockPlayerId);

      expect(result).toBeNull();
    });

    it('should return null when no active guess exists', async () => {
      priceService.getPrice.mockReturnValue({
        price: mockPrice,
        updatedAt: new Date(),
        isReady: true,
      });

      prismaService.$transaction.mockImplementation(async (callback: any) => {
        const mockTx = {
          $queryRaw: jest.fn().mockResolvedValue([]),
          guess: { update: jest.fn() },
          player: { update: jest.fn() },
        };
        return callback(mockTx);
      });

      const result = await service.resolveGuess(mockPlayerId);

      expect(result).toBeNull();
    });

    it('should return active guess without resolving if conditions not met (time)', async () => {
      const recentGuess = createMockGuess({
        guessedAt: new Date(), // Just created, not 60 seconds yet
      });

      priceService.getPrice.mockReturnValue({
        price: mockPrice + 100, // Price changed
        updatedAt: new Date(),
        isReady: true,
      });

      prismaService.$transaction.mockImplementation(async (callback: any) => {
        const mockTx = {
          $queryRaw: jest.fn().mockResolvedValue([recentGuess]),
          guess: { update: jest.fn() },
          player: { update: jest.fn() },
        };
        return callback(mockTx);
      });

      const result = await service.resolveGuess(mockPlayerId);

      expect(result).toEqual(recentGuess);
      expect(result?.resolvedAt).toBeNull();
    });

    it('should return active guess without resolving if price unchanged', async () => {
      const oldGuess = createMockGuess({
        guessedAt: new Date(Date.now() - 120000), // 2 minutes ago
        priceAtGuess: new Prisma.Decimal(mockPrice),
      });

      priceService.getPrice.mockReturnValue({
        price: mockPrice, // Same price
        updatedAt: new Date(),
        isReady: true,
      });

      prismaService.$transaction.mockImplementation(async (callback: any) => {
        const mockTx = {
          $queryRaw: jest.fn().mockResolvedValue([oldGuess]),
          guess: { update: jest.fn() },
          player: { update: jest.fn() },
        };
        return callback(mockTx);
      });

      const result = await service.resolveGuess(mockPlayerId);

      expect(result).toEqual(oldGuess);
      expect(result?.resolvedAt).toBeNull();
    });

    it('should resolve guess as win when direction matches price movement', async () => {
      const oldGuess = createMockGuess({
        guessedAt: new Date(Date.now() - 120000), // 2 minutes ago
        direction: 'up',
        priceAtGuess: new Prisma.Decimal(mockPrice),
      });

      const higherPrice = mockPrice + 100;
      const resolvedGuess = {
        ...oldGuess,
        resolvedAt: new Date(),
        resolvedPrice: new Prisma.Decimal(higherPrice),
        result: 'win',
      };

      priceService.getPrice.mockReturnValue({
        price: higherPrice,
        updatedAt: new Date(),
        isReady: true,
      });

      prismaService.$transaction.mockImplementation(async (callback: any) => {
        const mockTx = {
          $queryRaw: jest.fn().mockResolvedValue([oldGuess]),
          guess: { update: jest.fn().mockResolvedValue(resolvedGuess) },
          player: { update: jest.fn() },
        };
        return callback(mockTx);
      });

      const result = await service.resolveGuess(mockPlayerId);

      expect(result?.result).toBe('win');
    });

    it('should resolve guess as lose when direction does not match price movement', async () => {
      const oldGuess = createMockGuess({
        guessedAt: new Date(Date.now() - 120000), // 2 minutes ago
        direction: 'up',
        priceAtGuess: new Prisma.Decimal(mockPrice),
      });

      const lowerPrice = mockPrice - 100;
      const resolvedGuess = {
        ...oldGuess,
        resolvedAt: new Date(),
        resolvedPrice: new Prisma.Decimal(lowerPrice),
        result: 'lose',
      };

      priceService.getPrice.mockReturnValue({
        price: lowerPrice,
        updatedAt: new Date(),
        isReady: true,
      });

      prismaService.$transaction.mockImplementation(async (callback: any) => {
        const mockTx = {
          $queryRaw: jest.fn().mockResolvedValue([oldGuess]),
          guess: { update: jest.fn().mockResolvedValue(resolvedGuess) },
          player: { update: jest.fn() },
        };
        return callback(mockTx);
      });

      const result = await service.resolveGuess(mockPlayerId);

      expect(result?.result).toBe('lose');
    });
  });
});
