import { useState, useEffect } from 'react';
import { useBtcPrice, PRICE_REFETCH_INTERVAL_MS } from '@/hooks';
import { formatPrice, formatTimestamp } from '@/lib/formatters';
import { CardSkeleton } from './CardSkeleton';
import { CardError } from './CardError';

/** Threshold for considering data stale (ms) */
const STALE_THRESHOLD_MS = 10000;

/** How often to check for staleness (ms) */
const STALE_CHECK_INTERVAL_MS = 1000;

export function PriceDisplay() {
  const { data, isLoading, error, dataUpdatedAt } = useBtcPrice();
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  // Update current time periodically to enable staleness calculation
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, STALE_CHECK_INTERVAL_MS);
    return () => clearInterval(interval);
  }, []);

  if (isLoading) {
    return <CardSkeleton titleWidth="w-24" contentWidth="w-48" contentHeight="h-10" />;
  }

  if (error) {
    return <CardError label="BTC/USD" message="Failed to load price" />;
  }

  const isStale = currentTime - dataUpdatedAt > STALE_THRESHOLD_MS;

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-1">
        <p className="text-sm text-gray-400">BTC/USD</p>
        {isStale && (
          <span className="text-xs text-yellow-500 bg-yellow-500/20 px-2 py-0.5 rounded">
            Stale
          </span>
        )}
      </div>
      <p className="text-4xl font-bold text-btc-orange">{data ? formatPrice(data.price) : '---'}</p>
      <p className="text-xs text-gray-500 mt-2">
        Updated: {data ? formatTimestamp(data.updatedAt) : '---'} · Refreshes every {PRICE_REFETCH_INTERVAL_MS / 1000}s
      </p>
    </div>
  );
}
