import type {
  PriceResponse,
  PlayerResponse,
  CreateGuessRequest,
  GuessResponse,
  ActiveGuessResponse,
  ResolveResponse,
} from '@/types';

// Use environment variable for API base URL, defaults to '/api' for same-origin deployments
const API_BASE = import.meta.env.VITE_API_BASE ?? '/api';

class ApiError extends Error {
  status: number;
  data?: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    credentials: 'include', // Required for httpOnly cookies
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new ApiError(
      (data as { message?: string })?.message ?? `Request failed with status ${response.status}`,
      response.status,
      data,
    );
  }

  return response.json() as Promise<T>;
}

export const api = {
  // GET /api/price
  getPrice: (): Promise<PriceResponse> => fetchApi('/price'),

  // GET /api/player
  getPlayer: (): Promise<PlayerResponse> => fetchApi('/player'),

  // POST /api/guess
  createGuess: (data: CreateGuessRequest): Promise<GuessResponse> =>
    fetchApi('/guess', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // GET /api/guess
  getActiveGuess: (): Promise<ActiveGuessResponse> => fetchApi('/guess'),

  // POST /api/resolve
  resolveGuess: (): Promise<ResolveResponse> => fetchApi('/resolve', { method: 'POST' }),
};

export { ApiError };
