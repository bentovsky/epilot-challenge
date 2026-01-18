import type { Guess } from '@prisma/client';

export interface GuessResponseDto {
  id: string;
  direction: string;
  priceAtGuess: number;
  guessedAt: string;
}

export interface ResolvedGuessResponseDto extends GuessResponseDto {
  resolvedPrice: number | undefined;
  result: string | null;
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
 * @param guess - Must be a resolved guess with non-null resolvedAt
 * @throws Error if guess is not resolved (resolvedAt is null)
 */
export function toResolvedGuessResponse(
  guess: Guess,
): ResolvedGuessResponseDto {
  if (!guess.resolvedAt) {
    throw new Error('Cannot map unresolved guess to resolved response');
  }

  return {
    ...toGuessResponse(guess),
    resolvedPrice: guess.resolvedPrice?.toNumber(),
    result: guess.result,
    resolvedAt: guess.resolvedAt.toISOString(),
  };
}
