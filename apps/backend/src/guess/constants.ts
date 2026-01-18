/** Minimum time (in ms) before a guess can be resolved */
export const RESOLUTION_DELAY_MS = 60_000;

/**
 * Tolerance for floating point comparison.
 * Matches Decimal(20,8) precision in database schema.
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
