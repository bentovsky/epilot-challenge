import { useBtcPrice, PRICE_REFETCH_INTERVAL_MS } from '@/hooks';
import { formatPrice } from '@/lib/formatters';
import { CardSkeleton } from './CardSkeleton';
import { CardError } from './CardError';

export function PriceDisplay() {
  const { data, isLoading, error } = useBtcPrice();

  if (isLoading) {
    return <CardSkeleton titleWidth="w-24" contentWidth="w-48" contentHeight="h-10" />;
  }

  if (error) {
    return <CardError label="BTC/USD" message="Failed to load price" />;
  }

  return (
    <div className="card">
      <p className="text-sm text-gray-400 mb-1">BTC/USD</p>
      <p className="text-4xl font-bold text-btc-orange">{data ? formatPrice(data.price) : '---'}</p>
      <p className="text-xs text-gray-500 mt-2">
        Refreshes every {PRICE_REFETCH_INTERVAL_MS / 1000}s
      </p>
    </div>
  );
}
