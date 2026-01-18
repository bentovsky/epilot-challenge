import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { screen } from '@testing-library/react';
import { ResultToast } from './ResultToast';
import { renderWithProviders } from '@/test/utils';
import { api } from '@/lib/api';

// Mock the api module
vi.mock('@/lib/api', () => ({
  api: {
    getActiveGuess: vi.fn(),
    resolveGuess: vi.fn(),
    getPrice: vi.fn(),
  },
  ApiError: class extends Error {
    status: number;
    constructor(message: string, status: number) {
      super(message);
      this.status = status;
    }
  },
}));

const mockApi = api as unknown as {
  getActiveGuess: ReturnType<typeof vi.fn>;
  resolveGuess: ReturnType<typeof vi.fn>;
  getPrice: ReturnType<typeof vi.fn>;
};

describe('ResultToast', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mockApi.getActiveGuess.mockReset();
    mockApi.resolveGuess.mockReset();
    mockApi.getPrice.mockReset();
    // Default price mock - tests can override as needed
    mockApi.getPrice.mockResolvedValue({ price: 50000, updatedAt: new Date().toISOString(), isReady: true });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  describe('visibility', () => {
    it('should not render when no result', async () => {
      mockApi.getActiveGuess.mockResolvedValue({ active: false });
      mockApi.resolveGuess.mockResolvedValue({ resolved: false, message: 'No active guess' });

      renderWithProviders(<ResultToast />);

      await vi.waitFor(() => {
        expect(screen.queryByText(/correct/i)).not.toBeInTheDocument();
        expect(screen.queryByText(/wrong/i)).not.toBeInTheDocument();
      });
    });

    it('should render win message when result is win', async () => {
      const now = Date.now();
      mockApi.getActiveGuess.mockResolvedValue({
        active: true,
        id: 'test-guess',
        direction: 'up',
        priceAtGuess: 50000,
        guessedAt: new Date(now - 120000).toISOString(),
      });
      // Price must be different from priceAtGuess to trigger resolution
      mockApi.getPrice.mockResolvedValue({ price: 50100, updatedAt: new Date().toISOString(), isReady: true });
      mockApi.resolveGuess.mockResolvedValue({
        resolved: true,
        id: 'test-guess',
        direction: 'up',
        priceAtGuess: 50000,
        resolvedPrice: 50100,
        result: 'win',
        guessedAt: new Date(now - 120000).toISOString(),
        resolvedAt: new Date().toISOString(),
      });

      renderWithProviders(<ResultToast />);

      await vi.waitFor(() => {
        expect(screen.getByText(/correct/i)).toBeInTheDocument();
        expect(screen.getByText(/\+1 point/i)).toBeInTheDocument();
      });
    });

    it('should render lose message when result is lose', async () => {
      const now = Date.now();
      mockApi.getActiveGuess.mockResolvedValue({
        active: true,
        id: 'test-guess',
        direction: 'up',
        priceAtGuess: 50000,
        guessedAt: new Date(now - 120000).toISOString(),
      });
      // Price must be different from priceAtGuess to trigger resolution
      mockApi.getPrice.mockResolvedValue({ price: 49900, updatedAt: new Date().toISOString(), isReady: true });
      mockApi.resolveGuess.mockResolvedValue({
        resolved: true,
        id: 'test-guess',
        direction: 'up',
        priceAtGuess: 50000,
        resolvedPrice: 49900,
        result: 'lose',
        guessedAt: new Date(now - 120000).toISOString(),
        resolvedAt: new Date().toISOString(),
      });

      renderWithProviders(<ResultToast />);

      await vi.waitFor(() => {
        expect(screen.getByText(/wrong/i)).toBeInTheDocument();
        expect(screen.getByText(/-1 point/i)).toBeInTheDocument();
      });
    });
  });

  describe('emojis', () => {
    it('should show celebration emoji for win', async () => {
      const now = Date.now();
      mockApi.getActiveGuess.mockResolvedValue({
        active: true,
        id: 'test-guess',
        direction: 'up',
        priceAtGuess: 50000,
        guessedAt: new Date(now - 120000).toISOString(),
      });
      // Price must be different from priceAtGuess to trigger resolution
      mockApi.getPrice.mockResolvedValue({ price: 50100, updatedAt: new Date().toISOString(), isReady: true });
      mockApi.resolveGuess.mockResolvedValue({
        resolved: true,
        id: 'test-guess',
        direction: 'up',
        priceAtGuess: 50000,
        resolvedPrice: 50100,
        result: 'win',
        guessedAt: new Date(now - 120000).toISOString(),
        resolvedAt: new Date().toISOString(),
      });

      renderWithProviders(<ResultToast />);

      await vi.waitFor(() => {
        expect(screen.getByText('🎉')).toBeInTheDocument();
      });
    });

    it('should show sad emoji for lose', async () => {
      const now = Date.now();
      mockApi.getActiveGuess.mockResolvedValue({
        active: true,
        id: 'test-guess',
        direction: 'up',
        priceAtGuess: 50000,
        guessedAt: new Date(now - 120000).toISOString(),
      });
      // Price must be different from priceAtGuess to trigger resolution
      mockApi.getPrice.mockResolvedValue({ price: 49900, updatedAt: new Date().toISOString(), isReady: true });
      mockApi.resolveGuess.mockResolvedValue({
        resolved: true,
        id: 'test-guess',
        direction: 'up',
        priceAtGuess: 50000,
        resolvedPrice: 49900,
        result: 'lose',
        guessedAt: new Date(now - 120000).toISOString(),
        resolvedAt: new Date().toISOString(),
      });

      renderWithProviders(<ResultToast />);

      await vi.waitFor(() => {
        expect(screen.getByText('😔')).toBeInTheDocument();
      });
    });
  });
});
