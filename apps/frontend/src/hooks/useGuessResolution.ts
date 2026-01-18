import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { RESOLUTION_DELAY_MS, GUESS_START_KEY } from '@/lib/constants';
import { GUESS_QUERY_KEY, useActiveGuess } from './useGuess';
import { PLAYER_QUERY_KEY } from './usePlayer';
import { useBtcPrice } from './useBtcPrice';
import type { GuessResult } from '@/types';

const RESOLUTION_QUERY_KEY = ['guess-resolution'] as const;
const RESULT_DISPLAY_DURATION_MS = 3000;

/** Interval for updating the time-based countdown (ms) */
const TIME_UPDATE_INTERVAL_MS = 1000;

/** Get stored guess start time from localStorage */
function getStoredGuessStart(guessId: string): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = localStorage.getItem(GUESS_START_KEY);
    if (!stored) return null;
    const { id, startTime } = JSON.parse(stored) as { id: string; startTime: number };
    return id === guessId ? startTime : null;
  } catch {
    return null;
  }
}

/** Clear stored guess start time from localStorage */
function clearStoredGuessStart(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(GUESS_START_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Manages the resolution lifecycle for active guesses.
 *
 * IMPORTANT: The client-side timer (stored in localStorage) is for UX purposes only.
 * It provides a smooth countdown experience and determines when to START attempting
 * resolution via the API. The backend is the authoritative source for resolution timing
 * and validates that:
 * 1. At least 60 seconds have elapsed since the guess was created (using server timestamps)
 * 2. The price has actually changed since the guess was made
 *
 * This design prevents clock manipulation exploits while providing good UX even with
 * client-server clock skew.
 */
export function useGuessResolution() {
  const queryClient = useQueryClient();
  const { data: activeGuess } = useActiveGuess();
  const { data: priceData } = useBtcPrice();

  // Track cleared resolution by ID to handle manual clearing and auto-clear after timeout
  const [clearedResolutionId, setClearedResolutionId] = useState<string | null>(
    null,
  );

  // Track current time for countdown calculation (updated periodically)
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  // Track which resolution IDs we've already handled for cache invalidation
  // Using a ref here is safe: refs can be read/written in effects without lint issues
  const handledInvalidationRef = useRef<string | null>(null);

  const hasActiveGuess = activeGuess?.active === true;
  const guessId = hasActiveGuess ? activeGuess.id : null;

  // Get current price and price at guess for comparison
  const currentPrice = priceData?.price;
  const priceAtGuess = hasActiveGuess ? activeGuess.priceAtGuess : undefined;

  // Check if price has changed (required for resolution)
  const priceHasChanged =
    currentPrice !== undefined &&
    priceAtGuess !== undefined &&
    currentPrice !== priceAtGuess;

  // Get client-side guess start time from localStorage (set by useCreateGuess mutation)
  // Falls back to server timestamp for backwards compatibility on page refresh
  const guessStartTime = useMemo(() => {
    if (!activeGuess?.active) return null;

    // Try localStorage first (set when guess was created on this client)
    const stored = getStoredGuessStart(activeGuess.id);
    if (stored) return stored;

    // Fallback to server timestamp (for page refresh when localStorage was cleared)
    return new Date(activeGuess.guessedAt).getTime();
  }, [activeGuess]);

  // Clear localStorage when guess is no longer active
  useEffect(() => {
    if (!hasActiveGuess) {
      clearStoredGuessStart();
    }
  }, [hasActiveGuess]);

  // Update currentTime immediately when a new guess starts (avoids stale time on first render)
  // Uses setTimeout to make the state update async, satisfying the lint rule
  useEffect(() => {
    if (guessStartTime !== null) {
      const timeoutId = setTimeout(() => {
        setCurrentTime(Date.now());
      }, 0);
      return () => clearTimeout(timeoutId);
    }
  }, [guessStartTime]);

  // Calculate remaining time based on client-side start time
  const remainingMs = useMemo(() => {
    if (!guessStartTime) return null;
    const elapsed = currentTime - guessStartTime;
    return Math.max(0, RESOLUTION_DELAY_MS - elapsed);
  }, [guessStartTime, currentTime]);

  // Update current time periodically when there's an active guess
  useEffect(() => {
    if (!hasActiveGuess) {
      return;
    }

    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, TIME_UPDATE_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [hasActiveGuess]);

  // Reset the handled invalidation ref when guess changes
  useEffect(() => {
    handledInvalidationRef.current = null;
  }, [guessId]);

  // Enable the resolve query when timer has finished
  // Backend validates if price has changed before resolving
  const canAttemptResolve = hasActiveGuess && remainingMs === 0;

  // Use react-query to poll for resolution
  // Once resolved, query.data.resolved will be true and we use that to stop polling
  const query = useQuery({
    queryKey: RESOLUTION_QUERY_KEY,
    queryFn: api.resolveGuess,
    enabled: canAttemptResolve,
    staleTime: 1000,
    // Poll every 2 seconds when timer is done and price has changed, but only if not yet resolved
    // Once query.data.resolved is true, polling stops automatically
    refetchInterval: (query) => {
      if (query.state.data?.resolved) return false;
      return canAttemptResolve && priceHasChanged ? 2000 : false;
    },
  });

  // Derive lastResult from query data
  const lastResult = useMemo((): GuessResult | null => {
    const data = query.data;
    if (!data?.resolved) {
      return null;
    }

    // Check if this resolution was cleared
    if (clearedResolutionId === data.id) {
      return null;
    }

    return data.result;
  }, [query.data, clearedResolutionId]);

  // Handle cache invalidation side effect (only once per resolution)
  useEffect(() => {
    const data = query.data;
    if (!data?.resolved) {
      return;
    }

    // Skip if we already handled this resolution (ref read is safe in effects)
    if (handledInvalidationRef.current === data.id) {
      return;
    }

    // Mark as handled
    handledInvalidationRef.current = data.id;

    // Invalidate caches to refresh data
    void queryClient.invalidateQueries({ queryKey: GUESS_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: PLAYER_QUERY_KEY });

    // Auto-clear result after display duration
    const resolutionId = data.id;
    const timeout = setTimeout(() => {
      setClearedResolutionId(resolutionId);
    }, RESULT_DISPLAY_DURATION_MS);

    return () => clearTimeout(timeout);
  }, [query.data, queryClient]);

  const clearResult = useCallback(() => {
    const data = query.data;
    if (data?.resolved) {
      setClearedResolutionId(data.id);
    }
  }, [query.data]);

  return {
    ...query,
    remainingMs,
    lastResult,
    clearResult,
  };
}
