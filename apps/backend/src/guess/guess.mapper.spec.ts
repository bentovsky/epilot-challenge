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
    it('should include all required fields with correct types', () => {
      const guess = createMockGuess();

      const result = toGuessResponse(guess);

      expect(result).toEqual({
        id: mockGuessId,
        direction: 'up',
        priceAtGuess: mockPrice,
        guessedAt: '2024-01-15T12:00:00.000Z',
      });
      expect(typeof result.priceAtGuess).toBe('number');
      expect(typeof result.guessedAt).toBe('string');
    });

    it('should handle down direction', () => {
      const guess = createMockGuess({ direction: 'down' });

      const result = toGuessResponse(guess);

      expect(result.direction).toBe('down');
    });

    it.each([
      [0.00001234, 0.00001234, 'very small'],
      [99999999.99999999, 99999999.99999999, 'very large'],
    ])('should handle %s decimal values', (input, expected, _description) => {
      const guess = createMockGuess({
        priceAtGuess: new Prisma.Decimal(input),
      });

      const result = toGuessResponse(guess);

      expect(result.priceAtGuess).toBeCloseTo(expected, 6);
    });
  });

  describe('toResolvedGuessResponse', () => {
    it('should throw error if guess is not resolved', () => {
      const unresolvedGuess = createMockGuess({ resolvedAt: null });

      expect(() => toResolvedGuessResponse(unresolvedGuess)).toThrow(
        'Cannot map unresolved guess to resolved response',
      );
    });

    it('should include all fields with correct types', () => {
      const resolvedPrice = 50100.12345678;
      const resolvedGuess = createMockGuess({
        resolvedAt: new Date('2024-01-15T12:01:30Z'),
        resolvedPrice: new Prisma.Decimal(resolvedPrice),
        result: 'win',
      });

      const result = toResolvedGuessResponse(resolvedGuess);

      // Base fields from toGuessResponse
      expect(result.id).toBe(mockGuessId);
      expect(result.direction).toBe('up');
      expect(result.priceAtGuess).toBe(mockPrice);
      expect(result.guessedAt).toBe('2024-01-15T12:00:00.000Z');
      // Resolved-specific fields
      expect(result.resolvedPrice).toBe(resolvedPrice);
      expect(typeof result.resolvedPrice).toBe('number');
      expect(result.resolvedAt).toBe('2024-01-15T12:01:30.000Z');
      expect(typeof result.resolvedAt).toBe('string');
      expect(result.result).toBe('win');
    });

    it.each([
      ['win', 50100.0],
      ['lose', 49900.0],
    ])('should handle %s result', (resultValue, price) => {
      const resolvedGuess = createMockGuess({
        resolvedAt: new Date('2024-01-15T12:01:30Z'),
        resolvedPrice: new Prisma.Decimal(price),
        result: resultValue,
      });

      const result = toResolvedGuessResponse(resolvedGuess);

      expect(result.result).toBe(resultValue);
    });

    it.each([
      [
        'null resolvedPrice',
        { resolvedPrice: null, result: 'win' },
        'Resolved guess must have resolvedPrice - data integrity error',
      ],
      [
        'invalid result value',
        { resolvedPrice: new Prisma.Decimal(50100.0), result: 'invalid' },
        'Resolved guess must have valid result - data integrity error',
      ],
    ])('should throw error for %s (data integrity)', (_desc, overrides, errorMsg) => {
      const resolvedGuess = createMockGuess({
        resolvedAt: new Date('2024-01-15T12:01:30Z'),
        ...overrides,
      });

      expect(() => toResolvedGuessResponse(resolvedGuess)).toThrow(errorMsg);
    });
  });
});
