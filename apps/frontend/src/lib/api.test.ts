import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { api, ApiError } from './api';

// Mock fetch globally
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('api', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('ApiError', () => {
    it('should create ApiError with correct properties', () => {
      const error = new ApiError('Test error', 400, { detail: 'Invalid input' });
      expect(error.message).toBe('Test error');
      expect(error.status).toBe(400);
      expect(error.data).toEqual({ detail: 'Invalid input' });
      expect(error.name).toBe('ApiError');
    });

    it('should extend Error class', () => {
      const error = new ApiError('Test', 500);
      expect(error).toBeInstanceOf(Error);
    });
  });

  describe('getPrice', () => {
    it('should fetch price with correct endpoint', async () => {
      const mockResponse = { price: 50000, updatedAt: '2024-01-01T00:00:00Z', isReady: true };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await api.getPrice();

      expect(mockFetch).toHaveBeenCalledWith('/api/price', expect.objectContaining({
        credentials: 'include',
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
        }),
      }));
      expect(result).toEqual(mockResponse);
    });

    it('should throw ApiError on failed request', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({ message: 'Internal server error' }),
      });

      await expect(api.getPrice()).rejects.toThrow(ApiError);
      await expect(api.getPrice()).rejects.toThrow('Internal server error');
    });
  });

  describe('getPlayer', () => {
    it('should fetch player with correct endpoint', async () => {
      const mockResponse = { id: 'test-id', score: 5, createdAt: '2024-01-01T00:00:00Z' };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await api.getPlayer();

      expect(mockFetch).toHaveBeenCalledWith('/api/player', expect.any(Object));
      expect(result).toEqual(mockResponse);
    });
  });

  describe('createGuess', () => {
    it('should POST guess with direction in body', async () => {
      const mockResponse = { id: 'guess-id', direction: 'up', priceAtGuess: 50000, guessedAt: '2024-01-01T00:00:00Z' };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await api.createGuess({ direction: 'up' });

      expect(mockFetch).toHaveBeenCalledWith('/api/guess', expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ direction: 'up' }),
        credentials: 'include',
      }));
      expect(result).toEqual(mockResponse);
    });

    it('should handle down direction', async () => {
      const mockResponse = { id: 'guess-id', direction: 'down', priceAtGuess: 50000, guessedAt: '2024-01-01T00:00:00Z' };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      await api.createGuess({ direction: 'down' });

      expect(mockFetch).toHaveBeenCalledWith('/api/guess', expect.objectContaining({
        body: JSON.stringify({ direction: 'down' }),
      }));
    });
  });

  describe('getActiveGuess', () => {
    it('should GET active guess', async () => {
      const mockResponse = { active: true, id: 'guess-id', direction: 'up', priceAtGuess: 50000, guessedAt: '2024-01-01T00:00:00Z' };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await api.getActiveGuess();

      expect(mockFetch).toHaveBeenCalledWith('/api/guess', expect.any(Object));
      expect(result).toEqual(mockResponse);
    });

    it('should handle no active guess response', async () => {
      const mockResponse = { active: false };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await api.getActiveGuess();

      expect(result).toEqual({ active: false });
    });
  });

  describe('resolveGuess', () => {
    it('should POST to resolve endpoint', async () => {
      const mockResponse = { resolved: true, id: 'guess-id', result: 'win' };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await api.resolveGuess();

      expect(mockFetch).toHaveBeenCalledWith('/api/resolve', expect.objectContaining({
        method: 'POST',
      }));
      expect(result).toEqual(mockResponse);
    });

    it('should handle unresolved response', async () => {
      const mockResponse = { resolved: false, message: 'Guess not yet resolvable', remainingMs: 30000 };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await api.resolveGuess();

      expect(result).toEqual(mockResponse);
    });
  });

  describe('error handling', () => {
    it('should use status code in error message when response has no message', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({}),
      });

      await expect(api.getPrice()).rejects.toThrow('Request failed with status 404');
    });

    it('should handle JSON parse errors in error response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => {
          throw new Error('Invalid JSON');
        },
      });

      await expect(api.getPrice()).rejects.toThrow('Request failed with status 500');
    });
  });
});
