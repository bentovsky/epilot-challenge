import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { PriceDisplay, ScoreDisplay, GuessButtons, PendingGuess, ResultToast } from '@/components';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      refetchOnWindowFocus: true,
    },
  },
});

function GameLayout() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-800 bg-btc-dark/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <h1 className="text-2xl font-bold text-center">
            <span className="text-btc-orange">BTC</span> Price Prediction
          </h1>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 container mx-auto px-4 py-8 max-w-2xl">
        <div className="space-y-6">
          {/* Stats Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <PriceDisplay />
            <ScoreDisplay />
          </div>

          {/* Pending Guess (if active) */}
          <PendingGuess />

          {/* Guess Buttons */}
          <GuessButtons />

          {/* Game Rules */}
          <div className="card bg-btc-dark/50 text-sm text-gray-400">
            <h2 className="font-semibold text-white mb-2">How to Play</h2>
            <ul className="list-disc list-inside space-y-1">
              <li>Guess if BTC price will go UP or DOWN</li>
              <li>Your guess resolves after 60 seconds AND a price change</li>
              <li>Correct guess: +1 point | Wrong guess: -1 point</li>
              <li>Only one active guess at a time</li>
            </ul>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-800 py-4">
        <p className="text-center text-sm text-gray-500">Price data from Binance</p>
      </footer>

      {/* Result Toast (fixed position) */}
      <ResultToast />
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <GameLayout />
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
