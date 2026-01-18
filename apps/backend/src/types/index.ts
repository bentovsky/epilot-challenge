import { Request } from 'express';

/**
 * Request type before player middleware runs.
 * playerId may not be present yet.
 */
export interface PlayerRequest extends Request {
  playerId?: string;
}

/**
 * Request type after player middleware has validated/created player.
 * playerId is guaranteed to be present.
 */
export interface AuthenticatedPlayerRequest extends Request {
  playerId: string;
}

export interface PriceData {
  price: number;
  updatedAt: Date;
  isReady: boolean;
}

export type GuessDirection = 'up' | 'down';
export type GuessResult = 'win' | 'lose';
