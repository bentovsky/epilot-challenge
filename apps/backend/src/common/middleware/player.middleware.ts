import { Injectable, NestMiddleware } from '@nestjs/common';
import { Response, NextFunction, CookieOptions } from 'express';
import type { PlayerRequest } from '../../types';
import { PlayerService } from '../../player';

const COOKIE_NAME = 'player_id';

/** Cookie expiration: 1 year in milliseconds */
const COOKIE_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;

const isProduction = process.env.NODE_ENV === 'production';

const COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  // 'none' is required for cross-site cookies (different domains in production)
  // 'lax' works for same-site development
  sameSite: isProduction ? 'none' : 'lax',
  maxAge: COOKIE_MAX_AGE_MS,
};

// UUID v4 regex pattern for validation
const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isValidUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_V4_REGEX.test(value);
}

@Injectable()
export class PlayerMiddleware implements NestMiddleware {
  constructor(private readonly playerService: PlayerService) {}

  async use(
    req: PlayerRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const cookieValue: unknown = req.cookies?.[COOKIE_NAME];

    // Validate UUID format before database lookup
    if (isValidUuid(cookieValue)) {
      const existingPlayer = await this.playerService.findById(cookieValue);
      if (existingPlayer) {
        req.playerId = cookieValue;
        next();
        return;
      }
    }

    // Create new player if no valid session exists
    const player = await this.playerService.create();
    res.cookie(COOKIE_NAME, player.id, COOKIE_OPTIONS);

    req.playerId = player.id;
    next();
  }
}
