interface CardErrorProps {
  label: string;
  message?: string;
}

export function CardError({ label, message = 'Error' }: CardErrorProps) {
  return (
    <div className="card border border-red-500/50">
      <p className="text-sm text-gray-400">{label}</p>
      <p className="text-red-400">{message}</p>
    </div>
  );
}
