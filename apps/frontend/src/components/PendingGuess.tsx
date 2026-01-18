import { useActiveGuess, useGuessResolution } from '@/hooks';
import { DIRECTION_CONFIG } from '@/lib/ui-constants';
import { formatPrice, formatCountdown } from '@/lib/formatters';

export function PendingGuess() {
  const { data: activeGuess } = useActiveGuess();
  const { remainingMs } = useGuessResolution();

  if (!activeGuess?.active) {
    return null;
  }

  const { direction, priceAtGuess } = activeGuess;
  const config = DIRECTION_CONFIG[direction];
  const isNearResolution = remainingMs !== null && remainingMs <= 10000;

  return (
    <div className="card border-2 border-btc-orange/50">
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-gray-400">Active Guess</p>
        <span className={`text-2xl px-3 py-1 rounded-lg ${config.badgeColor}`}>
          {config.icon} {config.label}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-gray-500">Price at guess</p>
          <p className="text-lg font-semibold">{formatPrice(priceAtGuess)}</p>
        </div>
        <div>
          <p className="text-xs text-gray-500">Time remaining</p>
          <p
            className={`text-lg font-semibold ${
              isNearResolution ? 'text-btc-orange animate-pulse' : ''
            }`}
          >
            {formatCountdown(remainingMs)}
          </p>
        </div>
      </div>

      <div className="mt-4 bg-btc-darker rounded-lg p-3">
        <div className="flex items-center gap-2">
          <span className="animate-spin text-btc-orange">&#8987;</span>
          <p className="text-sm text-gray-400">
            {remainingMs !== null && remainingMs <= 0
              ? 'Waiting for price change...'
              : 'Waiting for resolution...'}
          </p>
        </div>
      </div>
    </div>
  );
}
