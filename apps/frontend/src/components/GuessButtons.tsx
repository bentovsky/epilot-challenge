import { useCreateGuess, useHasActiveGuess, useBtcPrice } from '@/hooks';
import { DIRECTION_CONFIG } from '@/lib/constants';
import type { GuessDirection } from '@/types';

interface GuessButtonProps {
  direction: GuessDirection;
  disabled: boolean;
  isLoading: boolean;
  onClick: () => void;
}

function GuessButton({ direction, disabled, isLoading, onClick }: GuessButtonProps) {
  const config = DIRECTION_CONFIG[direction];

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || isLoading}
      className={`btn-primary flex-1 flex items-center justify-center gap-2 ${config.color}`}
    >
      {isLoading ? (
        <span className="animate-spin">&#8987;</span>
      ) : (
        <span className="text-2xl">{config.icon}</span>
      )}
      <span className="text-lg font-bold">{config.label}</span>
    </button>
  );
}

export function GuessButtons() {
  const { data: priceData } = useBtcPrice();
  const hasActiveGuess = useHasActiveGuess();
  const createGuess = useCreateGuess();

  const disabled = hasActiveGuess || !priceData || createGuess.isPending;

  return (
    <div className="card">
      <p className="text-sm text-gray-400 mb-4 text-center">
        {hasActiveGuess
          ? 'Wait for your guess to resolve...'
          : 'Will the price go up or down in 60 seconds?'}
      </p>
      <div className="flex gap-4">
        <GuessButton
          direction="up"
          disabled={disabled}
          isLoading={createGuess.isPending && createGuess.variables === 'up'}
          onClick={() => createGuess.mutate('up')}
        />
        <GuessButton
          direction="down"
          disabled={disabled}
          isLoading={createGuess.isPending && createGuess.variables === 'down'}
          onClick={() => createGuess.mutate('down')}
        />
      </div>
      {createGuess.error && (
        <p className="text-red-400 text-sm mt-3 text-center">
          Failed to submit guess. Please try again.
        </p>
      )}
    </div>
  );
}
