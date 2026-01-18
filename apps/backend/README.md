# BTC Prediction Game - Backend

NestJS API server for the BTC Price Prediction Game.

## Tech Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| NestJS | 11.0 | Web framework |
| Prisma | 7.2 | Database ORM |
| PostgreSQL | 15+ | Database (via Supabase) |
| TypeScript | 5.7 | Language |
| Jest | 30.0 | Testing |
| ws | 8.19 | Binance WebSocket client |

## Module Architecture

```
src/
├── main.ts                 # Bootstrap & CORS configuration
├── app.module.ts           # Root module
├── common/
│   ├── decorators/
│   │   └── player-id.decorator.ts   # @PlayerId() param decorator
│   ├── filters/
│   │   └── http-exception.filter.ts # Global exception handler
│   └── middleware/
│       └── player.middleware.ts     # Session cookie management
├── prisma/
│   ├── prisma.module.ts    # Database module
│   └── prisma.service.ts   # Prisma client singleton
├── player/
│   ├── player.module.ts
│   ├── player.service.ts   # CRUD operations
│   └── player.controller.ts
├── guess/
│   ├── guess.module.ts
│   ├── guess.service.ts    # Submission & resolution logic
│   ├── guess.controller.ts # POST /api/guess, GET /api/guess
│   ├── resolve.controller.ts # POST /api/resolve
│   ├── guess.mapper.ts     # Entity → DTO mapping
│   ├── constants.ts        # GUESS_TIMEOUT_MS = 60000
│   └── dto/
│       └── create-guess.dto.ts
├── price/
│   ├── price.module.ts
│   ├── price.service.ts    # Binance WebSocket + REST fallback
│   └── price.controller.ts
└── health/
    ├── health.module.ts
    ├── health.service.ts   # DB + price service checks
    └── health.controller.ts
```

## Database Schema

```prisma
model Player {
  id        String   @id @default(uuid())
  score     Int      @default(0)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  guesses   Guess[]
}

model Guess {
  id            String    @id @default(uuid())
  playerId      String
  direction     String    // 'up' | 'down'
  priceAtGuess  Decimal   @db.Decimal(18, 8)
  guessedAt     DateTime  @default(now())
  resolvedAt    DateTime?
  resolvedPrice Decimal?  @db.Decimal(18, 8)
  result        String?   // 'win' | 'lose'
  player        Player    @relation(...)

  @@index([playerId, resolvedAt])  // Efficient pending guess lookup
}
```

**Key Constraint:** PostgreSQL EXCLUDE constraint ensures only one pending guess per player at the database level.

## API Endpoints

### GET /api/health
Health check for database and price service.

**Response:**
```json
{
  "status": "ok",
  "database": "connected",
  "priceService": "connected"
}
```

### GET /api/player
Get or create player session. Sets `player_id` cookie if new.

**Response:**
```json
{
  "id": "uuid",
  "score": 0,
  "createdAt": "2024-01-15T..."
}
```

### GET /api/price
Get current BTC/USD price from Binance.

**Response:**
```json
{
  "price": 97234.56,
  "timestamp": "2024-01-15T..."
}
```

### POST /api/guess
Submit a new price prediction.

**Request:**
```json
{
  "direction": "up" | "down"
}
```

**Response (201):**
```json
{
  "id": "uuid",
  "direction": "up",
  "priceAtGuess": 97234.56,
  "guessedAt": "2024-01-15T..."
}
```

**Error (409):** Active guess already exists.

### GET /api/guess
Get the player's active (pending) guess.

**Response (200):**
```json
{
  "id": "uuid",
  "direction": "up",
  "priceAtGuess": 97234.56,
  "guessedAt": "2024-01-15T..."
}
```

**Response (204):** No active guess.

### POST /api/resolve
Check and resolve pending guess if conditions are met.

**Conditions:**
1. At least 60 seconds have passed since guess
2. Current price differs from price at guess

**Response (200) - Resolved:**
```json
{
  "resolved": true,
  "result": "win" | "lose",
  "priceAtGuess": 97234.56,
  "resolvedPrice": 97456.78,
  "newScore": 1
}
```

**Response (200) - Not ready:**
```json
{
  "resolved": false,
  "reason": "time_not_elapsed" | "price_unchanged" | "no_pending_guess"
}
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `DATABASE_SSL_REJECT_UNAUTHORIZED` | No | Set to `false` for Supabase |
| `PORT` | No | Server port (default: 3000) |
| `NODE_ENV` | No | `development` or `production` |
| `FRONTEND_URL` | Yes (prod) | Frontend origin for CORS |

Example `.env`:
```bash
DATABASE_URL="postgresql://postgres:password@db.xxx.supabase.co:5432/postgres"
DATABASE_SSL_REJECT_UNAUTHORIZED=false
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:3001
```

## Development

### Prerequisites
- Node.js 20+
- PostgreSQL database

### Setup

```bash
# Install dependencies
npm install

# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate deploy

# Start in watch mode
npm run start:dev
```

### Scripts

| Command | Description |
|---------|-------------|
| `npm run start:dev` | Development with hot reload |
| `npm run start:prod` | Production mode |
| `npm run build` | Compile TypeScript |
| `npm test` | Run unit tests |
| `npm run test:watch` | Tests in watch mode |
| `npm run test:cov` | Test coverage report |
| `npm run lint` | ESLint + auto-fix |
| `npm run format` | Prettier formatting |

### Database Commands

```bash
# Open Prisma Studio (GUI)
npx prisma studio

# Create new migration
npx prisma migrate dev --name migration_name

# Deploy migrations
npx prisma migrate deploy

# Reset database (caution!)
npx prisma migrate reset
```

## Testing

Tests are located alongside source files with `.spec.ts` extension.

```bash
# Run all tests
npm test

# Run specific test file
npm test -- guess.service.spec.ts

# Run with coverage
npm run test:cov
```

### Test Coverage

Key areas tested:
- `guess.service.ts` - Guess resolution logic
- `price.service.ts` - Price fetching and caching
- `player.middleware.ts` - Session cookie handling

## Price Service Details

The price service uses a dual-source strategy:

1. **Primary: Binance WebSocket**
   - Connects to `wss://stream.binance.com:9443/ws/btcusdt@trade`
   - Receives real-time trade updates
   - Auto-reconnects on disconnect

2. **Fallback: Binance REST API**
   - `GET https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT`
   - Used when WebSocket is unavailable
   - 5-second cache to avoid rate limits

## Session Management

Player sessions use httpOnly cookies:

1. **New visitor**: Middleware creates player in DB, sets `player_id` cookie
2. **Returning visitor**: Middleware reads cookie, fetches player from DB
3. **Cookie options**: `httpOnly`, `sameSite: lax`, 1-year expiry

The `@PlayerId()` decorator extracts the player ID from the request context for use in controllers.

## Error Handling

Global exception filter (`http-exception.filter.ts`) ensures consistent error responses:

```json
{
  "statusCode": 409,
  "message": "Active guess already exists",
  "error": "Conflict"
}
```

## Production Deployment

See the [root README](../../README.md) for full deployment instructions.

Quick checklist:
1. Set `NODE_ENV=production`
2. Configure `DATABASE_URL` with SSL
3. Set `FRONTEND_URL` for CORS
4. Run `npx prisma migrate deploy`
5. Build with `npm run build`
6. Start with `npm run start:prod`
