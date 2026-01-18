import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { RESOLUTION_DELAY_MS } from '@/lib/constants';
import { GUESS_QUERY_KEY, useActiveGuess } from './useGuess';
import { PLAYER_QUERY_KEY } from './usePlayer';
import type { GuessResult } from '@/types';

const RESOLUTION_QUERY_KEY = ['guess-resolution'] as const;
const NORMAL_POLL_INTERVAL = 5000;
const FAST_POLL_INTERVAL = 2000;
const RESULT_DISPLAY_DURATION_MS = 3000;

/** Time threshold to switch to fast polling (ms before resolution) */
const FAST_POLL_THRESHOLD_MS = 15000;

/** Interval for updating the time-based poll interval (ms) */
const TIME_UPDATE_INTERVAL_MS = 1000;

export function useGuessResolution() {
  const queryClient = useQueryClient();
  const { data: activeGuess } = useActiveGuess();

  // Track cleared resolution by ID to handle manual clearing and auto-clear after timeout
  const [clearedResolutionId, setClearedResolutionId] = useState<string | null>(
    null,
  );

  // Track current time for poll interval calculation (updated periodically)
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  // Track if we've already handled cache invalidation for this resolution
  const handledInvalidationRef = useRef<string | null>(null);

  const hasActiveGuess = activeGuess?.active === true;

  // Memoize guessedAt
  const guessedAt = useMemo(() => {
    if (!activeGuess?.active) return null;
    return new Date(activeGuess.guessedAt);
  }, [activeGuess]);

  const guessId = hasActiveGuess ? activeGuess.id : null;

  // Calculate remaining time based on current time state
  const remainingMs = useMemo(() => {
    if (!guessedAt) return null;
    const elapsed = currentTime - guessedAt.getTime();
    return Math.max(0, RESOLUTION_DELAY_MS - elapsed);
  }, [guessedAt, currentTime]);

  // Calculate poll interval based on remaining time
  const pollInterval = useMemo(() => {
    if (!hasActiveGuess) return NORMAL_POLL_INTERVAL;
    if (remainingMs !== null && remainingMs < FAST_POLL_THRESHOLD_MS && remainingMs > 0) {
      return FAST_POLL_INTERVAL;
    }
    return NORMAL_POLL_INTERVAL;
  }, [hasActiveGuess, remainingMs]);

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

  // Reset invalidation tracking when guess changes
  useEffect(() => {
    handledInvalidationRef.current = null;
  }, [guessId]);

  const query = useQuery({
    queryKey: RESOLUTION_QUERY_KEY,
    queryFn: api.resolveGuess,
    enabled: hasActiveGuess,
    refetchInterval: hasActiveGuess ? pollInterval : false,
    staleTime: 1000,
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

    // Skip if we already handled this resolution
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

  // Wrap remainingMs getter for API compatibility
  const getRemainingMs = useCallback(() => remainingMs, [remainingMs]);

  return {
    ...query,
    remainingMs: getRemainingMs(),
    lastResult,
    clearResult,
  };
}
