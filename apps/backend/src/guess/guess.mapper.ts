import type { Guess } from '@prisma/client';
import type { GuessResult } from '../types';

export interface GuessResponseDto {
  id: string;
  direction: string;
  priceAtGuess: number;
  guessedAt: string;
}

/**
 * Response DTO for a resolved guess.
 * All fields are required because this type is only used for guesses that have been resolved.
 */
export interface ResolvedGuessResponseDto extends GuessResponseDto {
  /** Price at resolution - always present for resolved guesses */
  resolvedPrice: number;
  /** Result of the guess - 'win' or 'lose' */
  result: GuessResult;
  /** ISO timestamp of when the guess was resolved */
  resolvedAt: string;
}

export function toGuessResponse(guess: Guess): GuessResponseDto {
  return {
    id: guess.id,
    direction: guess.direction,
    priceAtGuess: guess.priceAtGuess.toNumber(),
    guessedAt: guess.guessedAt.toISOString(),
  };
}

/**
 * Maps a resolved guess to response DTO.
 * @param guess - Must be a resolved guess with non-null resolvedAt, resolvedPrice, and result
 * @throws Error if guess is not fully resolved (missing required fields)
 */
export function toResolvedGuessResponse(
  guess: Guess,
): ResolvedGuessResponseDto {
  if (!guess.resolvedAt) {
    throw new Error('Cannot map unresolved guess to resolved response');
  }

  if (!guess.resolvedPrice) {
    throw new Error(
      'Resolved guess must have resolvedPrice - data integrity error',
    );
  }

  if (!guess.result || (guess.result !== 'win' && guess.result !== 'lose')) {
    throw new Error(
      'Resolved guess must have valid result - data integrity error',
    );
  }

  return {
    ...toGuessResponse(guess),
    resolvedPrice: guess.resolvedPrice.toNumber(),
    result: guess.result,
    resolvedAt: guess.resolvedAt.toISOString(),
  };
}
