import { usePlayer } from '@/hooks';
import { CardSkeleton } from './CardSkeleton';
import { CardError } from './CardError';

function getScoreColor(score: number): string {
  if (score > 0) return 'text-win';
  if (score < 0) return 'text-lose';
  return 'text-white';
}

export function ScoreDisplay() {
  const { data, isLoading, error } = usePlayer();

  if (isLoading) {
    return <CardSkeleton titleWidth="w-16" contentWidth="w-12" contentHeight="h-8" />;
  }

  if (error) {
    return <CardError label="Score" />;
  }

  const score = data?.score ?? 0;
  const scoreColor = getScoreColor(score);

  return (
    <div className="card">
      <p className="text-sm text-gray-400 mb-1">Your Score</p>
      <p className={`text-3xl font-bold ${scoreColor}`}>
        {score > 0 ? '+' : ''}
        {score}
      </p>
    </div>
  );
}
