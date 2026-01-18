import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { GuessDirection, ActiveGuessResponse } from '@/types';

export const GUESS_QUERY_KEY = ['active-guess'] as const;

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
    onMutate: () => {
      // Capture client time when mutation starts (before network latency)
      return { clientGuessedAt: new Date().toISOString() };
    },
    onSuccess: (data, _variables, context) => {
      // Use client's time for the countdown to avoid clock skew issues
      // The server's guessedAt may differ due to network latency or clock drift
      queryClient.setQueryData<ActiveGuessResponse>(GUESS_QUERY_KEY, {
        active: true,
        id: data.id,
        direction: data.direction,
        priceAtGuess: data.priceAtGuess,
        guessedAt: context?.clientGuessedAt ?? data.guessedAt,
      });
    },
  });
}

export function useHasActiveGuess(): boolean {
  const { data } = useActiveGuess();
  return data?.active === true;
}
