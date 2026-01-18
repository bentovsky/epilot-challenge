import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useGuessResolution } from './useGuessResolution';
import { createWrapper } from '@/test/utils';
import { api } from '@/lib/api';
import { RESOLUTION_DELAY_MS } from '@/lib/constants';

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

describe('useGuessResolution', () => {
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

  describe('remainingMs calculation', () => {
    it('should return null when no active guess', async () => {
      mockApi.getActiveGuess.mockResolvedValue({ active: false });
      mockApi.resolveGuess.mockResolvedValue({ resolved: false, message: 'No active guess' });

      const { result } = renderHook(() => useGuessResolution(), {
        wrapper: createWrapper(),
      });

      await vi.waitFor(() => {
        expect(result.current.remainingMs).toBeNull();
      });
    });

    it('should calculate remaining time when active guess exists', async () => {
      const now = Date.now();
      const guessedAt = new Date(now - 30000).toISOString(); // 30 seconds ago
      mockApi.getActiveGuess.mockResolvedValue({
        active: true,
        id: 'test-guess',
        direction: 'up',
        priceAtGuess: 50000,
        guessedAt,
      });
      mockApi.resolveGuess.mockResolvedValue({ resolved: false, message: 'Not yet' });

      const { result } = renderHook(() => useGuessResolution(), {
        wrapper: createWrapper(),
      });

      await vi.waitFor(() => {
        expect(result.current.remainingMs).not.toBeNull();
      });

      // Should be approximately 30 seconds remaining (60s - 30s elapsed)
      expect(result.current.remainingMs).toBeGreaterThan(0);
      expect(result.current.remainingMs).toBeLessThanOrEqual(RESOLUTION_DELAY_MS);
    });

    it('should return 0 when time has expired', async () => {
      const now = Date.now();
      const guessedAt = new Date(now - 120000).toISOString(); // 2 minutes ago
      mockApi.getActiveGuess.mockResolvedValue({
        active: true,
        id: 'test-guess',
        direction: 'up',
        priceAtGuess: 50000,
        guessedAt,
      });
      mockApi.resolveGuess.mockResolvedValue({ resolved: false, message: 'Waiting for price change' });

      const { result } = renderHook(() => useGuessResolution(), {
        wrapper: createWrapper(),
      });

      await vi.waitFor(() => {
        expect(result.current.remainingMs).toBe(0);
      });
    });
  });

  describe('lastResult', () => {
    it('should return null when guess is not resolved', async () => {
      mockApi.getActiveGuess.mockResolvedValue({ active: false });
      mockApi.resolveGuess.mockResolvedValue({ resolved: false, message: 'No active guess' });

      const { result } = renderHook(() => useGuessResolution(), {
        wrapper: createWrapper(),
      });

      await vi.waitFor(() => {
        expect(result.current.lastResult).toBeNull();
      });
    });

    it('should return win result when guess is resolved as win', async () => {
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

      const { result } = renderHook(() => useGuessResolution(), {
        wrapper: createWrapper(),
      });

      await vi.waitFor(() => {
        expect(result.current.lastResult).toBe('win');
      });
    });

    it('should return lose result when guess is resolved as lose', async () => {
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

      const { result } = renderHook(() => useGuessResolution(), {
        wrapper: createWrapper(),
      });

      await vi.waitFor(() => {
        expect(result.current.lastResult).toBe('lose');
      });
    });
  });

  describe('clearResult', () => {
    it('should clear the result when called', async () => {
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

      const { result } = renderHook(() => useGuessResolution(), {
        wrapper: createWrapper(),
      });

      await vi.waitFor(() => {
        expect(result.current.lastResult).toBe('win');
      });

      act(() => {
        result.current.clearResult();
      });

      expect(result.current.lastResult).toBeNull();
    });
  });
});
