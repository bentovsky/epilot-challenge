import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { GuessDirection, ActiveGuessResponse } from '@/types';

export const GUESS_QUERY_KEY = ['active-guess'] as const;

/** localStorage key for storing guess start time */
const GUESS_START_KEY = 'btc-guess-start';

/** Store guess start time in localStorage */
function setStoredGuessStart(guessId: string, startTime: number): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(GUESS_START_KEY, JSON.stringify({ id: guessId, startTime }));
  } catch {
    // Ignore storage errors
  }
}

export function useActiveGuess() {
  return useQuery({
    queryKey: GUESS_QUERY_KEY,
    queryFn: api.getActiveGuess,
    refetchInterval: 5000,
    staleTime: 2000,
  });
}

export function useCreateGuess() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (direction: GuessDirection) => api.createGuess({ direction }),
    onSuccess: (data) => {
      // Store client-side timestamp for countdown (avoids server clock skew)
      setStoredGuessStart(data.id, Date.now());

      queryClient.setQueryData<ActiveGuessResponse>(GUESS_QUERY_KEY, {
        active: true,
        id: data.id,
        direction: data.direction,
        priceAtGuess: data.priceAtGuess,
        guessedAt: data.guessedAt,
      });
    },
  });
}

export function useHasActiveGuess(): boolean {
  const { data } = useActiveGuess();
  return data?.active === true;
}
