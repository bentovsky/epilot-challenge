interface CardSkeletonProps {
  titleWidth?: string;
  contentWidth?: string;
  contentHeight?: string;
}

export function CardSkeleton({
  titleWidth = 'w-24',
  contentWidth = 'w-48',
  contentHeight = 'h-10',
}: CardSkeletonProps) {
  return (
    <div className="card animate-pulse">
      <div className={`h-4 bg-gray-700 rounded ${titleWidth} mb-2`} />
      <div className={`${contentHeight} bg-gray-700 rounded ${contentWidth}`} />
    </div>
  );
}
