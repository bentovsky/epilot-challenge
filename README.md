# BTC Price Prediction Game

A web app where users guess if the BTC/USD price will be higher or lower after 60 seconds.

## Live Demo

**Frontend**: [Your Vercel URL]
**Backend API**: [Your Railway URL]/api

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19 + Vite + TailwindCSS |
| Backend | NestJS 11 + Prisma |
| Database | PostgreSQL (Supabase) |
| Price Feed | Binance WebSocket |
| Hosting | Vercel (frontend) + Railway (backend) |

## Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Vercel    │────▶│   Railway   │────▶│  Supabase   │
│  (Frontend) │     │  (Backend)  │     │ (PostgreSQL)│
│  Vite/React │     │   NestJS    │     │             │
└─────────────┘     └─────────────┘     └─────────────┘
        │                   │
        │                   ▼
        │           ┌─────────────┐
        └──────────▶│   Binance   │
                    │  WebSocket  │
                    └─────────────┘
```

## Local Development

### Prerequisites

- Node.js 20+
- npm or pnpm
- PostgreSQL database (or Supabase account)

### Setup

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd btc-prediction-game
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up the database:
   ```bash
   cd apps/backend
   cp .env.example .env
   # Edit .env with your database credentials
   npx prisma migrate deploy
   cd ../..
   ```

4. Start the development servers:
   ```bash
   # Terminal 1 - Backend
   cd apps/backend
   npm run start:dev

   # Terminal 2 - Frontend
   cd apps/frontend
   npm run dev
   ```

5. Open http://localhost:3001 in your browser.

## Deployment

### Phase 1: Supabase Database Setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Enable the `btree_gist` extension in SQL Editor:
   ```sql
   CREATE EXTENSION IF NOT EXISTS btree_gist;
   ```
3. Get your connection string from **Project Settings > Database > Connection string (URI)**

### Phase 2: Run Database Migrations

From your local machine:

```bash
cd apps/backend
export DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@db.YOUR_PROJECT_REF.supabase.co:5432/postgres"
npx prisma migrate deploy
```

### Phase 3: Deploy Backend to Railway

1. Go to [railway.app](https://railway.app) > **New Project** > **Deploy from GitHub repo**
2. Configure the service:

   | Setting | Value |
   |---------|-------|
   | Root Directory | `apps/backend` |
   | Build Command | `npm install && npx prisma generate && npm run build` |
   | Start Command | `npm run start:prod` |

3. Set environment variables:

   | Variable | Value |
   |----------|-------|
   | `DATABASE_URL` | Your Supabase connection string |
   | `DATABASE_SSL_REJECT_UNAUTHORIZED` | `false` |
   | `NODE_ENV` | `production` |
   | `PORT` | `3000` |
   | `FRONTEND_URL` | (set after Vercel deploy) |

4. Deploy and note your Railway URL: `https://your-backend-xxx.railway.app`

### Phase 4: Deploy Frontend to Vercel

1. Go to [vercel.com](https://vercel.com) > **Add New Project** > Import your GitHub repo
2. Configure the project:

   | Setting | Value |
   |---------|-------|
   | Root Directory | `apps/frontend` |
   | Framework Preset | Vite |
   | Build Command | `npm run build` |
   | Output Directory | `dist` |

3. Set environment variables:

   | Variable | Value |
   |----------|-------|
   | `VITE_API_BASE` | `https://your-backend-xxx.railway.app/api` |

4. Deploy and note your Vercel URL: `https://your-app.vercel.app`

### Phase 5: Update Backend CORS

Go back to Railway and update the `FRONTEND_URL` environment variable with your Vercel URL.

## Environment Variables Reference

### Backend (Railway)

```bash
DATABASE_URL=postgresql://postgres:xxx@db.xxx.supabase.co:5432/postgres
DATABASE_SSL_REJECT_UNAUTHORIZED=false
NODE_ENV=production
PORT=3000
FRONTEND_URL=https://your-app.vercel.app
```

### Frontend (Vercel)

```bash
VITE_API_BASE=https://your-backend-xxx.railway.app/api
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check (database + price service) |
| GET | `/api/player` | Get or create player session |
| GET | `/api/price` | Get current BTC price |
| POST | `/api/guess` | Submit new guess (up/down) |
| GET | `/api/guess` | Get active guess for player |
| POST | `/api/resolve` | Check and resolve pending guess |

## Testing

```bash
# Backend tests
cd apps/backend
npm test

# Frontend tests
cd apps/frontend
npm test
```

## Project Structure

```
.
├── apps/
│   ├── backend/           # NestJS API
│   │   ├── src/
│   │   │   ├── common/    # Middleware, filters, decorators
│   │   │   ├── guess/     # Guess module
│   │   │   ├── health/    # Health check module
│   │   │   ├── player/    # Player module
│   │   │   ├── price/     # BTC price service (Binance WebSocket)
│   │   │   └── prisma/    # Database client
│   │   └── prisma/
│   │       └── schema.prisma
│   └── frontend/          # React + Vite
│       ├── src/
│       │   ├── components/
│       │   ├── hooks/
│       │   └── lib/
│       └── vercel.json
├── docs/                  # Architecture Decision Records
└── CLAUDE.md             # Project specifications
```

## Game Rules

- Display current score and latest BTC/USD price at all times
- Player chooses "up" or "down" guess
- Only one active guess allowed at a time (input locked while pending)
- Guess resolves when: price changes AND >= 60 seconds have passed
- Scoring: correct = +1 point, incorrect = -1 point
- New players start at score 0
- State persists across browser sessions (via httpOnly cookie)

## Troubleshooting

| Issue | Solution |
|-------|----------|
| CORS errors | Verify `FRONTEND_URL` matches Vercel domain exactly |
| Database connection fails | Ensure `btree_gist` extension is enabled |
| Build fails on Railway | Check root directory is `apps/backend` |
| API calls return 404 | Verify `VITE_API_BASE` includes `/api` suffix |
| Cookies not persisting | Ensure CORS has `credentials: true` |

## License

MIT
