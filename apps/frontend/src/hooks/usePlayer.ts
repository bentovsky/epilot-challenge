import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export const PLAYER_QUERY_KEY = ['player'] as const;

/**
 * Fetches player data including current score.
 * Uses window focus refetch to ensure score is up-to-date when user returns
 * to the tab (e.g., after making a guess in another tab).
 */
export function usePlayer() {
  return useQuery({
    queryKey: PLAYER_QUERY_KEY,
    queryFn: api.getPlayer,
    staleTime: 30000,
    refetchOnWindowFocus: true,
  });
}
