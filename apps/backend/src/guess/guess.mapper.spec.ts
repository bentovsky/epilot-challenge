import { Prisma } from '@prisma/client';
import { toGuessResponse, toResolvedGuessResponse } from './guess.mapper';

describe('guess.mapper', () => {
  const mockGuessId = '223e4567-e89b-12d3-a456-426614174001';
  const mockPlayerId = '123e4567-e89b-12d3-a456-426614174000';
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

  describe('toGuessResponse', () => {
    it('should convert Decimal to number for priceAtGuess', () => {
      const guess = createMockGuess();

      const result = toGuessResponse(guess);

      expect(typeof result.priceAtGuess).toBe('number');
      expect(result.priceAtGuess).toBe(mockPrice);
    });

    it('should convert Date to ISO string for guessedAt', () => {
      const guess = createMockGuess();

      const result = toGuessResponse(guess);

      expect(typeof result.guessedAt).toBe('string');
      expect(result.guessedAt).toBe('2024-01-15T12:00:00.000Z');
    });

    it('should include all required fields', () => {
      const guess = createMockGuess();

      const result = toGuessResponse(guess);

      expect(result).toEqual({
        id: mockGuessId,
        direction: 'up',
        priceAtGuess: mockPrice,
        guessedAt: '2024-01-15T12:00:00.000Z',
      });
    });

    it('should handle down direction', () => {
      const guess = createMockGuess({ direction: 'down' });

      const result = toGuessResponse(guess);

      expect(result.direction).toBe('down');
    });

    it('should handle very small decimal values', () => {
      const smallPrice = 0.00001234;
      const guess = createMockGuess({
        priceAtGuess: new Prisma.Decimal(smallPrice),
      });

      const result = toGuessResponse(guess);

      expect(result.priceAtGuess).toBe(smallPrice);
    });

    it('should handle very large decimal values', () => {
      const largePrice = 99999999.99999999;
      const guess = createMockGuess({
        priceAtGuess: new Prisma.Decimal(largePrice),
      });

      const result = toGuessResponse(guess);

      expect(result.priceAtGuess).toBeCloseTo(largePrice, 6);
    });
  });

  describe('toResolvedGuessResponse', () => {
    it('should throw error if guess is not resolved', () => {
      const unresolvedGuess = createMockGuess({ resolvedAt: null });

      expect(() => toResolvedGuessResponse(unresolvedGuess)).toThrow(
        'Cannot map unresolved guess to resolved response',
      );
    });

    it('should include all base fields from toGuessResponse', () => {
      const resolvedGuess = createMockGuess({
        resolvedAt: new Date('2024-01-15T12:01:30Z'),
        resolvedPrice: new Prisma.Decimal(50100.00),
        result: 'win',
      });

      const result = toResolvedGuessResponse(resolvedGuess);

      expect(result.id).toBe(mockGuessId);
      expect(result.direction).toBe('up');
      expect(result.priceAtGuess).toBe(mockPrice);
      expect(result.guessedAt).toBe('2024-01-15T12:00:00.000Z');
    });

    it('should convert resolvedPrice Decimal to number', () => {
      const resolvedPrice = 50100.12345678;
      const resolvedGuess = createMockGuess({
        resolvedAt: new Date('2024-01-15T12:01:30Z'),
        resolvedPrice: new Prisma.Decimal(resolvedPrice),
        result: 'win',
      });

      const result = toResolvedGuessResponse(resolvedGuess);

      expect(typeof result.resolvedPrice).toBe('number');
      expect(result.resolvedPrice).toBe(resolvedPrice);
    });

    it('should convert resolvedAt Date to ISO string', () => {
      const resolvedAt = new Date('2024-01-15T12:01:30Z');
      const resolvedGuess = createMockGuess({
        resolvedAt,
        resolvedPrice: new Prisma.Decimal(50100.00),
        result: 'win',
      });

      const result = toResolvedGuessResponse(resolvedGuess);

      expect(typeof result.resolvedAt).toBe('string');
      expect(result.resolvedAt).toBe('2024-01-15T12:01:30.000Z');
    });

    it('should include result field', () => {
      const resolvedGuess = createMockGuess({
        resolvedAt: new Date('2024-01-15T12:01:30Z'),
        resolvedPrice: new Prisma.Decimal(50100.00),
        result: 'win',
      });

      const result = toResolvedGuessResponse(resolvedGuess);

      expect(result.result).toBe('win');
    });

    it('should handle lose result', () => {
      const resolvedGuess = createMockGuess({
        resolvedAt: new Date('2024-01-15T12:01:30Z'),
        resolvedPrice: new Prisma.Decimal(49900.00),
        result: 'lose',
      });

      const result = toResolvedGuessResponse(resolvedGuess);

      expect(result.result).toBe('lose');
    });

    it('should handle undefined resolvedPrice', () => {
      const resolvedGuess = createMockGuess({
        resolvedAt: new Date('2024-01-15T12:01:30Z'),
        resolvedPrice: null,
        result: 'win',
      });

      const result = toResolvedGuessResponse(resolvedGuess);

      expect(result.resolvedPrice).toBeUndefined();
    });
  });
});
