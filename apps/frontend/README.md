# BTC Prediction Game - Frontend

React SPA for the BTC Price Prediction Game.

## Tech Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| React | 19.2 | UI framework |
| Vite | 7.2 | Build tool & dev server |
| TailwindCSS | 3.4 | Styling |
| TanStack Query | 5.90 | Server state management |
| Axios | 1.9 | HTTP client |
| TypeScript | 5.9 | Language |
| Vitest | 2.1 | Testing |

## Project Structure

```
src/
├── main.tsx              # React entry point
├── App.tsx               # Root component with QueryClientProvider
├── index.css             # Tailwind imports & global styles
├── types/
│   └── index.ts          # TypeScript interfaces
├── components/
│   ├── GuessButtons.tsx  # UP/DOWN prediction buttons
│   ├── PriceDisplay.tsx  # Current BTC price with refresh indicator
│   ├── ScoreDisplay.tsx  # Player score
│   ├── PendingGuess.tsx  # Active guess status & countdown
│   ├── ResultToast.tsx   # Win/lose notification toast
│   ├── CardSkeleton.tsx  # Loading placeholder
│   ├── CardError.tsx     # Error state display
│   └── index.ts          # Barrel exports
├── hooks/
│   ├── usePlayer.ts      # Player session management
│   ├── useBtcPrice.ts    # Price polling (5s interval)
│   ├── useGuess.ts       # Guess submission mutation
│   ├── useGuessResolution.ts # Resolution polling logic
│   └── index.ts
├── lib/
│   ├── api.ts            # Axios instance & API functions
│   ├── constants.ts      # Game constants (timeouts, intervals)
│   ├── ui-constants.ts   # UI configuration
│   ├── formatters.ts     # Price & time formatting utilities
│   └── index.ts
└── test/
    ├── setup.ts          # Vitest configuration
    └── utils.tsx         # Testing utilities (renderWithProviders)
```

## Component Architecture

### App.tsx
Root component that orchestrates the game:
- Initializes React Query provider
- Fetches player session on mount
- Manages toast notifications for results
- Coordinates data flow between components

### GuessButtons
Interactive buttons for making predictions.

**Props:**
- `onGuess(direction: 'up' | 'down')` - Callback when button clicked
- `disabled: boolean` - Disable when guess is pending

**Behavior:**
- Shows UP (green) and DOWN (red) buttons
- Disabled state with reduced opacity when active guess exists
- Loading spinner during submission

### PriceDisplay
Shows current BTC/USD price with real-time updates.

**Props:**
- `price: number` - Current BTC price
- `isStale: boolean` - Whether data is outdated
- `lastUpdated: Date` - Timestamp of last update

**Behavior:**
- Formats price with 2 decimal places and thousands separator
- Shows "Updating..." indicator when refetching
- Displays warning if price data is stale

### ScoreDisplay
Shows player's current score.

**Props:**
- `score: number` - Player score

**Behavior:**
- Color-coded: green for positive, red for negative, neutral for zero
- Animated score change effect

### PendingGuess
Shows active guess status with countdown timer.

**Props:**
- `guess: Guess` - Active guess object
- `currentPrice: number` - Current BTC price

**Behavior:**
- Shows direction (UP/DOWN) with icon
- Displays price at time of guess
- Countdown timer to 60-second mark
- Shows "Waiting for price change" after timer completes

### ResultToast
Toast notification for guess results.

**Props:**
- `result: 'win' | 'lose'` - Guess outcome
- `onClose()` - Dismiss callback

**Behavior:**
- Green background for win, red for lose
- Auto-dismisses after 3 seconds
- Shows score change (+1 or -1)

## Custom Hooks

### usePlayer
Manages player session state.

```typescript
const { player, isLoading, error } = usePlayer();
```

- Fetches player on mount via `GET /api/player`
- Caches result in React Query
- Handles new vs returning player (cookie-based)

### useBtcPrice
Polls BTC price at regular intervals.

```typescript
const { price, isStale, lastUpdated, refetch } = useBtcPrice();
```

- Polls every 5 seconds (configurable)
- Returns stale indicator for UI feedback
- Manual refetch available

### useGuess
Handles guess submission and active guess state.

```typescript
const {
  activeGuess,
  submitGuess,
  isSubmitting,
  refetchActiveGuess
} = useGuess();
```

- `submitGuess(direction)` - POST to `/api/guess`
- `activeGuess` - Current pending guess or null
- Invalidates queries on successful submission

### useGuessResolution
Monitors and resolves pending guesses.

```typescript
const {
  checkResolution,
  isChecking,
  lastResult
} = useGuessResolution();
```

- Calls `POST /api/resolve` to check resolution
- Returns result when guess is resolved
- Used by App.tsx to show result toast

## State Management

The app uses **TanStack React Query** for server state:

| Query Key | Endpoint | Refetch Interval |
|-----------|----------|------------------|
| `['player']` | `/api/player` | On mount only |
| `['price']` | `/api/price` | 5 seconds |
| `['guess']` | `/api/guess` | On demand |

**Why React Query over Redux/Zustand:**
- Server state naturally fits React Query's cache model
- Built-in refetching, caching, and stale management
- No boilerplate for async state handling
- Automatic background refetching

## Styling

Uses **TailwindCSS** with default configuration:

```css
/* index.css */
@tailwind base;
@tailwind components;
@tailwind utilities;
```

**Design System:**
- Dark theme with gray-900 background
- Card components with gray-800 background and rounded corners
- Green/red color coding for UP/DOWN and win/lose
- Responsive layout (mobile-first)

**Custom Classes:**
- `.card` - Base card styling
- `.btn-up` - Green UP button
- `.btn-down` - Red DOWN button

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_API_BASE` | No | API base URL (defaults to proxy in dev) |

**Development:** Uses Vite proxy to backend at `http://localhost:3000`

**Production:** Set `VITE_API_BASE` to Railway backend URL:
```bash
VITE_API_BASE=https://epilot-challenge-production.up.railway.app/api
```

## Development

### Prerequisites
- Node.js 20+

### Setup

```bash
# Install dependencies
npm install

# Start dev server (port 3001)
npm run dev
```

The dev server proxies `/api/*` requests to `http://localhost:3000` (backend).

### Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server |
| `npm run build` | TypeScript check + production build |
| `npm run preview` | Preview production build locally |
| `npm test` | Run Vitest once |
| `npm run test:watch` | Vitest in watch mode |
| `npm run test:coverage` | Generate coverage report |
| `npm run lint` | ESLint |

## Testing

Tests use **Vitest** with **Testing Library**.

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# Coverage
npm run test:coverage
```

### Test Files

| File | Tests |
|------|-------|
| `GuessButtons.test.tsx` | Button rendering, click handlers, disabled state |
| `ResultToast.test.tsx` | Win/lose display, auto-dismiss, close callback |
| `useGuessResolution.test.ts` | Resolution logic, timing, result handling |
| `api.test.ts` | API client functions |
| `formatters.test.ts` | Price/time formatting utilities |

### Testing Utilities

```typescript
// test/utils.tsx
import { renderWithProviders } from './utils';

// Wraps component in QueryClientProvider
const { getByText } = renderWithProviders(<MyComponent />);
```

## API Client

The `lib/api.ts` module provides typed API functions:

```typescript
// Get current price
const { price, timestamp } = await getPrice();

// Get player session
const player = await getPlayer();

// Submit guess
const guess = await submitGuess('up');

// Get active guess
const activeGuess = await getActiveGuess(); // null if none

// Check resolution
const result = await resolveGuess();
```

All functions use Axios with:
- `withCredentials: true` for cookies
- Base URL from `VITE_API_BASE` or proxy

## Build & Deployment

### Production Build

```bash
npm run build
```

Creates optimized bundle in `dist/`:
- Code splitting by route
- Asset hashing for cache busting
- Minified CSS and JS

### Vercel Deployment

The `vercel.json` configures:
- Root directory: `apps/frontend`
- Build command: `npm run build`
- Output: `dist`
- SPA routing (all routes → index.html)

See [root README](../../README.md) for full deployment instructions.

## Performance Considerations

- **Price polling**: 5-second interval balances freshness vs API load
- **Query caching**: React Query prevents redundant fetches
- **Bundle size**: Vite tree-shaking removes unused code
- **Lazy loading**: Components loaded on demand (future enhancement)
