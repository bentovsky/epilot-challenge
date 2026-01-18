import {
  Injectable,
  BadRequestException,
  ServiceUnavailableException,
  Logger,
} from '@nestjs/common';
import { Guess, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma';
import { PriceService } from '../price';
import type { GuessDirection, GuessResult } from '../types';
import {
  RESOLUTION_DELAY_MS,
  PRICE_EPSILON,
  MAX_SERIALIZATION_RETRIES,
  PG_SERIALIZATION_FAILURE_CODE,
  PRISMA_RAW_QUERY_ERROR_CODE,
  PG_EXCLUSION_VIOLATION_CODE,
} from './constants';

@Injectable()
export class GuessService {
  private readonly logger = new Logger(GuessService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly priceService: PriceService,
  ) {}

  async createGuess(
    playerId: string,
    direction: GuessDirection,
  ): Promise<Guess> {
    // Check if price service is ready (has received valid price from WebSocket)
    if (!this.priceService.isReady()) {
      throw new ServiceUnavailableException(
        'Price data not yet available. Please wait a moment and try again.',
      );
    }

    const activeGuess = await this.getActiveGuess(playerId);
    if (activeGuess) {
      throw new BadRequestException('You already have an active guess');
    }

    const { price } = this.priceService.getPrice();

    // Defense in depth: double-check price is valid
    if (price <= 0) {
      throw new ServiceUnavailableException('Invalid price data');
    }

    try {
      return await this.prisma.guess.create({
        data: {
          playerId,
          direction,
          priceAtGuess: new Prisma.Decimal(price),
        },
      });
    } catch (error) {
      // Handle database-level EXCLUDE constraint violation
      // This is a safety net for race conditions that bypass the application-level check
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === PG_EXCLUSION_VIOLATION_CODE
      ) {
        this.logger.warn(
          `Concurrent guess creation blocked by EXCLUDE constraint for player ${playerId}`,
        );
        throw new BadRequestException('You already have an active guess');
      }
      throw error;
    }
  }

  async getActiveGuess(playerId: string): Promise<Guess | null> {
    return this.prisma.guess.findFirst({
      where: {
        playerId,
        resolvedAt: null,
      },
      orderBy: {
        guessedAt: 'desc',
      },
    });
  }

  async resolveGuess(playerId: string): Promise<Guess | null> {
    const { price: currentPrice } = this.priceService.getPrice();

    // Validate price is available
    if (currentPrice <= 0) {
      this.logger.warn(
        `Cannot resolve guess for player ${playerId}: invalid price (${currentPrice})`,
      );
      return null;
    }

    // Retry loop for serialization failures
    for (let attempt = 1; attempt <= MAX_SERIALIZATION_RETRIES; attempt++) {
      try {
        return await this.executeResolution(playerId, currentPrice);
      } catch (error) {
        // Check for serialization failure (PostgreSQL error 40001)
        // For raw queries, Prisma wraps with P2010 and includes the PG error in the message
        if (this.isSerializationError(error)) {
          this.logger.warn(
            `Serialization failure on attempt ${attempt}/${MAX_SERIALIZATION_RETRIES} for player ${playerId}`,
          );
          if (attempt === MAX_SERIALIZATION_RETRIES) {
            this.logger.error(
              `Max serialization retries exceeded for player ${playerId}`,
            );
            throw error;
          }
          // Exponential backoff: 10ms, 20ms, 40ms...
          await this.delay(10 * Math.pow(2, attempt - 1));
          continue;
        }
        throw error;
      }
    }

    return null;
  }

  private isSerializationError(error: unknown): boolean {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
      return false;
    }

    // Direct PostgreSQL serialization error
    if (error.code === PG_SERIALIZATION_FAILURE_CODE) {
      return true;
    }

    // Raw query error (P2010) that wraps a PostgreSQL serialization error
    if (error.code === PRISMA_RAW_QUERY_ERROR_CODE) {
      // Check if the error message contains the PostgreSQL serialization error code
      return error.message.includes(PG_SERIALIZATION_FAILURE_CODE);
    }

    return false;
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Executes the guess resolution within a serializable transaction.
   *
   * IMPLEMENTATION NOTE: Raw SQL with FOR UPDATE locking
   * =====================================================
   * We use raw SQL here instead of Prisma's findFirst because Prisma doesn't support
   * SELECT ... FOR UPDATE syntax, which is required to prevent race conditions when
   * multiple resolution requests arrive simultaneously for the same player.
   *
   * The FOR UPDATE clause locks the selected row until the transaction commits,
   * ensuring that only one resolution can succeed even if multiple requests
   * call resolveGuess concurrently.
   *
   * Column Alias Mapping:
   * - PostgreSQL column names (snake_case) must be aliased to match Prisma's
   *   generated types (camelCase) for type compatibility
   * - Example: player_id -> "playerId", price_at_guess -> "priceAtGuess"
   *
   * Type Conversion Note:
   * - The raw query returns priceAtGuess as a string (PostgreSQL Decimal representation)
   * - We must convert it back to Prisma.Decimal for the canResolve/calculateResult methods
   *
   * @param playerId - The player whose guess should be resolved
   * @param currentPrice - The current BTC price to compare against
   * @returns The resolved guess, the unresolved guess if not yet resolvable, or null if no active guess
   */
  private async executeResolution(
    playerId: string,
    currentPrice: number,
  ): Promise<Guess | null> {
    // Use transaction with row-level locking to prevent race conditions
    return this.prisma.$transaction(
      async (tx) => {
        // Raw SQL is required here because Prisma doesn't support FOR UPDATE locking.
        // Column aliases map PostgreSQL snake_case to Prisma's camelCase field names.
        const activeGuesses = await tx.$queryRaw<Guess[]>`
          SELECT
            id,
            player_id AS "playerId",
            direction,
            price_at_guess AS "priceAtGuess",
            guessed_at AS "guessedAt",
            resolved_at AS "resolvedAt",
            resolved_price AS "resolvedPrice",
            result
          FROM guesses
          WHERE player_id = ${playerId}::uuid
            AND resolved_at IS NULL
          ORDER BY guessed_at DESC
          LIMIT 1
          FOR UPDATE
        `;

        const activeGuess = activeGuesses[0];
        if (!activeGuess) {
          return null;
        }

        // Raw query returns priceAtGuess as string (PostgreSQL Decimal serialization).
        // Convert back to Prisma.Decimal for type compatibility with canResolve/calculateResult.
        const guessWithDecimal = {
          ...activeGuess,
          priceAtGuess: new Prisma.Decimal(
            activeGuess.priceAtGuess as unknown as string,
          ),
        };

        if (!this.canResolve(guessWithDecimal, currentPrice)) {
          return guessWithDecimal;
        }

        const result = this.calculateResult(guessWithDecimal, currentPrice);

        // Update guess within transaction
        const resolvedGuess = await tx.guess.update({
          where: { id: activeGuess.id },
          data: {
            resolvedAt: new Date(),
            resolvedPrice: new Prisma.Decimal(currentPrice),
            result,
          },
        });

        // Update score within same transaction to ensure atomicity
        const scoreDelta = result === 'win' ? 1 : -1;
        await tx.player.update({
          where: { id: playerId },
          data: {
            score: { increment: scoreDelta },
          },
        });

        return resolvedGuess;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  }

  private canResolve(guess: Guess, currentPrice: number): boolean {
    const elapsed = Date.now() - guess.guessedAt.getTime();
    const priceAtGuess = guess.priceAtGuess.toNumber();

    // Use tolerance-based comparison for floating point numbers
    const priceChanged = Math.abs(currentPrice - priceAtGuess) > PRICE_EPSILON;

    return elapsed >= RESOLUTION_DELAY_MS && priceChanged;
  }

  private calculateResult(guess: Guess, currentPrice: number): GuessResult {
    const priceAtGuess = guess.priceAtGuess.toNumber();
    const wentUp = currentPrice > priceAtGuess;

    return (guess.direction === 'up') === wentUp ? 'win' : 'lose';
  }
}
