import { useEffect, useRef, useMemo } from 'react';
import { useGuessResolution } from '@/hooks';
import type { GuessResult } from '@/types';

const RESULT_CONFIG: Record<GuessResult, { bg: string; emoji: string; message: string }> = {
  win: { bg: 'bg-win', emoji: '\uD83C\uDF89', message: 'Correct! +1 point' },
  lose: { bg: 'bg-lose', emoji: '\uD83D\uDE14', message: 'Wrong! -1 point' },
};

/** Duration to show the toast before fade out (ms) */
const TOAST_DISPLAY_DURATION_MS = 2700;

/** Duration of fade out animation (ms) */
const FADE_OUT_DURATION_MS = 300;

/**
 * ResultToast component displays the result of a guess resolution.
 *
 * Implementation note: Uses direct DOM manipulation via refs for fade animation
 * to comply with react-hooks/set-state-in-effect lint rule. This avoids calling
 * setState within useEffect which can cause cascading renders.
 */
export function ResultToast() {
  const { lastResult, clearResult } = useGuessResolution();
  const toastRef = useRef<HTMLDivElement>(null);

  // Derive visibility from lastResult presence
  const visible = lastResult !== null;

  // Handle auto-dismiss after display duration
  useEffect(() => {
    if (!lastResult) {
      return;
    }

    // Reset to visible state for new results
    if (toastRef.current) {
      toastRef.current.classList.remove('opacity-0', '-translate-y-4');
      toastRef.current.classList.add('opacity-100', 'translate-y-0');
    }

    const timeout = setTimeout(() => {
      // Trigger fade out animation via DOM
      if (toastRef.current) {
        toastRef.current.classList.add('opacity-0', '-translate-y-4');
        toastRef.current.classList.remove('opacity-100', 'translate-y-0');
      }
      setTimeout(clearResult, FADE_OUT_DURATION_MS);
    }, TOAST_DISPLAY_DURATION_MS);

    return () => clearTimeout(timeout);
  }, [lastResult, clearResult]);

  const config = useMemo(() => {
    return lastResult ? RESULT_CONFIG[lastResult] : null;
  }, [lastResult]);

  if (!visible || !config) return null;

  return (
    <div
      ref={toastRef}
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 opacity-100 translate-y-0"
    >
      <div className={`${config.bg} px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3`}>
        <span className="text-3xl">{config.emoji}</span>
        <p className="text-lg font-bold text-white">{config.message}</p>
      </div>
    </div>
  );
}
