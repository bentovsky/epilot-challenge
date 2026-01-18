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
    onSuccess: (data) => {
      // Update the active guess cache immediately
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
