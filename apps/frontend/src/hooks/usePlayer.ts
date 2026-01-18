import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export const PLAYER_QUERY_KEY = ['player'] as const;

export function usePlayer() {
  return useQuery({
    queryKey: PLAYER_QUERY_KEY,
    queryFn: api.getPlayer,
    staleTime: 30000,
  });
}
