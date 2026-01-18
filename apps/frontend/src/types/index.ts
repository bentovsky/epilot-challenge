// API Response Types (matching backend exactly)

export interface PriceResponse {
  price: number;
  updatedAt: string;
  isReady: boolean;
}

export interface PlayerResponse {
  id: string;
  score: number;
  createdAt: string;
}

export interface CreateGuessRequest {
  direction: 'up' | 'down';
}

export interface GuessResponse {
  id: string;
  direction: 'up' | 'down';
  priceAtGuess: number;
  guessedAt: string;
}

export type ActiveGuessResponse =
  | { active: false }
  | {
      active: true;
      id: string;
      direction: 'up' | 'down';
      priceAtGuess: number;
      guessedAt: string;
    };

export type ResolveResponse =
  | {
      resolved: false;
      message: string;
      remainingMs?: number;
      guessedAt?: string;
    }
  | {
      resolved: true;
      id: string;
      direction: 'up' | 'down';
      priceAtGuess: number;
      resolvedPrice: number;
      result: 'win' | 'lose';
      guessedAt: string;
      resolvedAt: string;
    };

// Domain Types
export type GuessDirection = 'up' | 'down';
export type GuessResult = 'win' | 'lose';
