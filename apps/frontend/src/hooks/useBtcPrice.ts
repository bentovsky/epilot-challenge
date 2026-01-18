import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export const PRICE_QUERY_KEY = ['btc-price'] as const;

/** How often to poll the price API (ms) */
export const PRICE_REFETCH_INTERVAL_MS = 5000;

/** How long price data is considered fresh (ms) */
const PRICE_STALE_TIME_MS = 3000;

export function useBtcPrice() {
  return useQuery({
    queryKey: PRICE_QUERY_KEY,
    queryFn: api.getPrice,
    refetchInterval: PRICE_REFETCH_INTERVAL_MS,
    staleTime: PRICE_STALE_TIME_MS,
  });
}
