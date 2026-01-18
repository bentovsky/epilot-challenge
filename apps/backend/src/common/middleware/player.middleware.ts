import { Injectable, NestMiddleware } from '@nestjs/common';
import { Response, NextFunction, CookieOptions } from 'express';
import type { PlayerRequest } from '../../types';
import { PlayerService } from '../../player';

const COOKIE_NAME = 'player_id';

/** Cookie expiration: 1 year in milliseconds */
const COOKIE_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;

/** Cache TTL for player existence check: 60 seconds */
const PLAYER_CACHE_TTL_MS = 60_000;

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

interface CacheEntry {
  exists: boolean;
  cachedAt: number;
}

/**
 * Simple in-memory cache for player existence checks.
 * Only caches player IDs that exist to avoid repeated database lookups on every request.
 * Cache entries expire after PLAYER_CACHE_TTL_MS.
 */
const playerExistsCache = new Map<string, CacheEntry>();

function getCachedPlayerExists(playerId: string): boolean | null {
  const entry = playerExistsCache.get(playerId);
  if (!entry) return null;

  // Check if cache entry has expired
  if (Date.now() - entry.cachedAt > PLAYER_CACHE_TTL_MS) {
    playerExistsCache.delete(playerId);
    return null;
  }

  return entry.exists;
}

function setCachedPlayerExists(playerId: string, exists: boolean): void {
  // Only cache if player exists (avoid caching negative results that might be temporary)
  if (exists) {
    playerExistsCache.set(playerId, { exists, cachedAt: Date.now() });
  } else {
    // Clear any stale entry for non-existent players
    playerExistsCache.delete(playerId);
  }
}

/**
 * Clears the player existence cache. Exported for testing purposes.
 */
export function clearPlayerExistsCache(): void {
  playerExistsCache.clear();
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
      // Check cache first to avoid database lookup on every request
      const cachedExists = getCachedPlayerExists(cookieValue);

      if (cachedExists === true) {
        req.playerId = cookieValue;
        next();
        return;
      }

      // Cache miss or expired - check database
      if (cachedExists === null) {
        const existingPlayer = await this.playerService.findById(cookieValue);
        if (existingPlayer) {
          setCachedPlayerExists(cookieValue, true);
          req.playerId = cookieValue;
          next();
          return;
        }
        // Player not found - clear any stale cache entry
        setCachedPlayerExists(cookieValue, false);
      }
    }

    // Create new player if no valid session exists
    const player = await this.playerService.create();
    res.cookie(COOKIE_NAME, player.id, COOKIE_OPTIONS);

    // Cache the new player
    setCachedPlayerExists(player.id, true);

    req.playerId = player.id;
    next();
  }
}
