import { useCreateGuess, useHasActiveGuess, useBtcPrice } from '@/hooks';
import { DIRECTION_CONFIG } from '@/lib/ui-constants';
import type { GuessDirection } from '@/types';

interface GuessButtonProps {
  direction: GuessDirection;
  disabled: boolean;
  isLoading: boolean;
  onClick: () => void;
}

function LoadingSpinner() {
  return (
    <svg
      className="animate-spin h-6 w-6"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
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
        <LoadingSpinner />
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
