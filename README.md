# BTC Price Prediction Game

A real-time web application where users predict whether the BTC/USD price will be higher or lower after 60 seconds.

## Live Demo

| Environment | URL |
|-------------|-----|
| **Frontend** | [epilot-challenge-tau.vercel.app](https://epilot-challenge-tau.vercel.app/) |
| **Backend API** | [epilot-challenge-production.up.railway.app/api](https://epilot-challenge-production.up.railway.app/api) |

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19 + Vite + TailwindCSS |
| Backend | NestJS 11 + Prisma 7 |
| Database | PostgreSQL (Supabase) |
| Price Feed | Binance WebSocket + REST fallback |
| Hosting | Vercel (frontend) + Railway (backend) |

## Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│     Vercel      │────▶│     Railway     │────▶│    Supabase     │
│   (Frontend)    │     │    (Backend)    │     │  (PostgreSQL)   │
│  React + Vite   │     │     NestJS      │     │                 │
└─────────────────┘     └─────────────────┘     └─────────────────┘
         │                       │
         │                       ▼
         │               ┌─────────────────┐
         └──────────────▶│     Binance     │
                         │    WebSocket    │
                         └─────────────────┘
```

## Architecture Decisions & Trade-offs

### PostgreSQL + Supabase over DynamoDB

**Decision:** Used PostgreSQL via Supabase instead of DynamoDB as originally suggested in requirements.

**Rationale:**
- **EXCLUDE constraint support**: PostgreSQL allows database-level enforcement of "one active guess per player" using `EXCLUDE` constraints with `btree_gist` extension—impossible in DynamoDB
- **Prisma ORM**: Provides type-safe database operations with excellent TypeScript integration
- **Supabase free tier**: Generous limits for a challenge project without AWS credential setup
- **Relational integrity**: Foreign key constraints with cascade delete ensure data consistency

**Trade-off:** DynamoDB would offer better scalability for high-traffic scenarios, but PostgreSQL's constraint enforcement simplifies application logic significantly.

### NestJS over Next.js API Routes

**Decision:** Separated backend as a standalone NestJS application instead of using Next.js API routes.

**Rationale:**
- **Clear separation of concerns**: Frontend and backend can be deployed, scaled, and developed independently
- **NestJS architecture**: Modules, dependency injection, and decorators provide better structure for a growing API
- **WebSocket support**: Native support for real-time price streaming from Binance
- **Testing**: Better isolated unit testing with Jest and dependency injection

**Trade-off:** Adds deployment complexity (two services vs one), but improves maintainability and scalability.

### Binance WebSocket with REST Fallback

**Decision:** Primary price feed via Binance WebSocket, falling back to REST API if WebSocket disconnects.

**Rationale:**
- **Real-time updates**: WebSocket provides instant price updates without polling overhead
- **Reliability**: REST fallback ensures the game works even if WebSocket connection fails
- **No API key required**: Both Binance endpoints are public

**Trade-off:** WebSocket requires connection management and reconnection logic.

### Cookie-based Sessions over JWT

**Decision:** Used httpOnly cookies for player session management instead of JWT tokens.

**Rationale:**
- **Simplicity**: No token refresh logic needed
- **Security**: httpOnly cookies are not accessible via JavaScript (XSS protection)
- **Persistence**: Browser handles cookie storage automatically
- **Stateless**: Player ID in cookie, state in database

**Trade-off:** Requires CORS credentials configuration for cross-origin requests.

### Database-level Constraint for One Active Guess

**Decision:** Enforced "one pending guess per player" at database level using PostgreSQL EXCLUDE constraint.

**Rationale:**
- **Race condition prevention**: Database constraint prevents concurrent guess submissions
- **Single source of truth**: No need for application-level locking or checks
- **Atomic operations**: Constraint checked within the same transaction as INSERT

**Trade-off:** Requires `btree_gist` extension which isn't available in all PostgreSQL providers.

## Project Structure

```
.
├── apps/
│   ├── backend/           # NestJS API server
│   │   ├── src/
│   │   │   ├── common/    # Middleware, filters, decorators
│   │   │   ├── guess/     # Guess submission & resolution
│   │   │   ├── health/    # Health check endpoint
│   │   │   ├── player/    # Player session management
│   │   │   ├── price/     # BTC price service (Binance)
│   │   │   └── prisma/    # Database client
│   │   └── prisma/
│   │       └── schema.prisma
│   └── frontend/          # React + Vite SPA
│       └── src/
│           ├── components/  # UI components
│           ├── hooks/       # Custom React hooks
│           └── lib/         # Utilities & API client
├── package.json           # Workspace root
└── CLAUDE.md              # Project specifications
```

## Game Rules

1. Current BTC/USD price is displayed at all times
2. Player clicks **UP** or **DOWN** to predict price direction
3. Only one active guess allowed (buttons disabled while pending)
4. Guess resolves when **both** conditions are met:
   - At least 60 seconds have passed
   - Price has changed from the initial value
5. **Correct prediction**: +1 point | **Incorrect**: -1 point
6. Score persists across browser sessions

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check (database + price service) |
| GET | `/api/player` | Get or create player session |
| GET | `/api/price` | Get current BTC price |
| POST | `/api/guess` | Submit new guess (up/down) |
| GET | `/api/guess` | Get active guess for player |
| POST | `/api/resolve` | Check and resolve pending guess |

## Local Development

### Prerequisites

- Node.js 20+
- npm
- PostgreSQL database (or [Supabase](https://supabase.com) account)

### Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/bentovsky/epilot-challenge.git
   cd epilot-challenge
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure the database:**
   ```bash
   cd apps/backend
   cp .env.example .env
   # Edit .env with your DATABASE_URL
   npx prisma migrate deploy
   cd ../..
   ```

4. **Start development servers:**
   ```bash
   # Terminal 1 - Backend (port 3000)
   cd apps/backend && npm run start:dev

   # Terminal 2 - Frontend (port 3001)
   cd apps/frontend && npm run dev
   ```

5. **Open** [http://localhost:3001](http://localhost:3001)

## Testing

```bash
# Run all tests
npm test

# Backend tests only
cd apps/backend && npm test

# Frontend tests only
cd apps/frontend && npm test

# With coverage
npm test -- --coverage
```

## Deployment

### 1. Supabase Database

1. Create a project at [supabase.com](https://supabase.com)
2. Enable the `btree_gist` extension:
   ```sql
   CREATE EXTENSION IF NOT EXISTS btree_gist;
   ```
3. Copy the connection string from **Settings > Database**

### 2. Run Migrations

```bash
cd apps/backend
DATABASE_URL="your-supabase-url" npx prisma migrate deploy
```

### 3. Deploy Backend (Railway)

| Setting | Value |
|---------|-------|
| Root Directory | `apps/backend` |
| Build Command | `npm install && npx prisma generate && npm run build` |
| Start Command | `npm run start:prod` |

**Environment Variables:**
```
DATABASE_URL=postgresql://...
DATABASE_SSL_REJECT_UNAUTHORIZED=false
NODE_ENV=production
PORT=3000
FRONTEND_URL=https://your-app.vercel.app
```

### 4. Deploy Frontend (Vercel)

| Setting | Value |
|---------|-------|
| Root Directory | `apps/frontend` |
| Framework | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |

**Environment Variables:**
```
VITE_API_BASE=https://your-backend.railway.app/api
```

### 5. Update CORS

Set `FRONTEND_URL` in Railway to your Vercel domain.

## Troubleshooting

| Issue | Solution |
|-------|----------|
| CORS errors | Verify `FRONTEND_URL` matches Vercel domain exactly |
| Database connection fails | Ensure `btree_gist` extension is enabled |
| Build fails on Railway | Check root directory is `apps/backend` |
| API calls return 404 | Verify `VITE_API_BASE` includes `/api` suffix |
| Cookies not persisting | Ensure CORS has `credentials: true` |
| Price not updating | Check Binance WebSocket connection in backend logs |

## License

MIT
