/** Minimum time (in ms) before a guess can be resolved */
export const RESOLUTION_DELAY_MS = 60_000;

/**
 * Tolerance for floating point comparison when determining if price has changed.
 *
 * Value: 10^-8 = 0.00000001
 *
 * This matches the 8 decimal places defined in the database schema (Decimal(20,8)).
 * Any price difference smaller than this is considered "no change" because the
 * database cannot store more precision than 8 decimal places anyway.
 *
 * Example: If priceAtGuess=50000.12345678 and currentPrice=50000.12345679,
 * the difference (0.00000001) equals PRICE_EPSILON, so it's treated as "no change".
 */
export const PRICE_EPSILON = 0.00000001;

/** Maximum retry attempts for serialization failures in transactions */
export const MAX_SERIALIZATION_RETRIES = 3;

/** PostgreSQL error code for serialization failure */
export const PG_SERIALIZATION_FAILURE_CODE = '40001';

/** Prisma error code for raw query failures */
export const PRISMA_RAW_QUERY_ERROR_CODE = 'P2010';

/** PostgreSQL error code for exclusion constraint violation */
export const PG_EXCLUSION_VIOLATION_CODE = '23P01';
