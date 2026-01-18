import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GuessButtons } from './GuessButtons';
import { renderWithProviders } from '@/test/utils';
import { api } from '@/lib/api';

// Mock the api module
vi.mock('@/lib/api', () => ({
  api: {
    getPrice: vi.fn(),
    getActiveGuess: vi.fn(),
    createGuess: vi.fn(),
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
  getPrice: ReturnType<typeof vi.fn>;
  getActiveGuess: ReturnType<typeof vi.fn>;
  createGuess: ReturnType<typeof vi.fn>;
};

describe('GuessButtons', () => {
  beforeEach(() => {
    mockApi.getPrice.mockReset();
    mockApi.getActiveGuess.mockReset();
    mockApi.createGuess.mockReset();
  });

  describe('rendering', () => {
    it('should render up and down buttons', async () => {
      mockApi.getPrice.mockResolvedValue({ price: 50000, updatedAt: new Date().toISOString(), isReady: true });
      mockApi.getActiveGuess.mockResolvedValue({ active: false });

      renderWithProviders(<GuessButtons />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /up/i })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /down/i })).toBeInTheDocument();
      });
    });

    it('should show prompt text when no active guess', async () => {
      mockApi.getPrice.mockResolvedValue({ price: 50000, updatedAt: new Date().toISOString(), isReady: true });
      mockApi.getActiveGuess.mockResolvedValue({ active: false });

      renderWithProviders(<GuessButtons />);

      await waitFor(() => {
        expect(screen.getByText(/will the price go up or down/i)).toBeInTheDocument();
      });
    });

    it('should show waiting text when active guess exists', async () => {
      mockApi.getPrice.mockResolvedValue({ price: 50000, updatedAt: new Date().toISOString(), isReady: true });
      mockApi.getActiveGuess.mockResolvedValue({
        active: true,
        id: 'test-guess',
        direction: 'up',
        priceAtGuess: 50000,
        guessedAt: new Date().toISOString(),
      });

      renderWithProviders(<GuessButtons />);

      await waitFor(() => {
        expect(screen.getByText(/wait for your guess to resolve/i)).toBeInTheDocument();
      });
    });
  });

  describe('button states', () => {
    it('should disable buttons when there is an active guess', async () => {
      mockApi.getPrice.mockResolvedValue({ price: 50000, updatedAt: new Date().toISOString(), isReady: true });
      mockApi.getActiveGuess.mockResolvedValue({
        active: true,
        id: 'test-guess',
        direction: 'up',
        priceAtGuess: 50000,
        guessedAt: new Date().toISOString(),
      });

      renderWithProviders(<GuessButtons />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /up/i })).toBeDisabled();
        expect(screen.getByRole('button', { name: /down/i })).toBeDisabled();
      });
    });

    it('should enable buttons when no active guess and price is available', async () => {
      mockApi.getPrice.mockResolvedValue({ price: 50000, updatedAt: new Date().toISOString(), isReady: true });
      mockApi.getActiveGuess.mockResolvedValue({ active: false });

      renderWithProviders(<GuessButtons />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /up/i })).toBeEnabled();
        expect(screen.getByRole('button', { name: /down/i })).toBeEnabled();
      });
    });
  });

  describe('interactions', () => {
    it('should call createGuess with "up" when up button is clicked', async () => {
      const user = userEvent.setup();
      mockApi.getPrice.mockResolvedValue({ price: 50000, updatedAt: new Date().toISOString(), isReady: true });
      mockApi.getActiveGuess.mockResolvedValue({ active: false });
      mockApi.createGuess.mockResolvedValue({
        id: 'new-guess',
        direction: 'up',
        priceAtGuess: 50000,
        guessedAt: new Date().toISOString(),
      });

      renderWithProviders(<GuessButtons />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /up/i })).toBeEnabled();
      });

      await user.click(screen.getByRole('button', { name: /up/i }));

      await waitFor(() => {
        expect(mockApi.createGuess).toHaveBeenCalledWith({ direction: 'up' });
      });
    });

    it('should call createGuess with "down" when down button is clicked', async () => {
      const user = userEvent.setup();
      mockApi.getPrice.mockResolvedValue({ price: 50000, updatedAt: new Date().toISOString(), isReady: true });
      mockApi.getActiveGuess.mockResolvedValue({ active: false });
      mockApi.createGuess.mockResolvedValue({
        id: 'new-guess',
        direction: 'down',
        priceAtGuess: 50000,
        guessedAt: new Date().toISOString(),
      });

      renderWithProviders(<GuessButtons />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /down/i })).toBeEnabled();
      });

      await user.click(screen.getByRole('button', { name: /down/i }));

      await waitFor(() => {
        expect(mockApi.createGuess).toHaveBeenCalledWith({ direction: 'down' });
      });
    });
  });

  describe('error handling', () => {
    it('should show error message when createGuess fails', async () => {
      const user = userEvent.setup();
      mockApi.getPrice.mockResolvedValue({ price: 50000, updatedAt: new Date().toISOString(), isReady: true });
      mockApi.getActiveGuess.mockResolvedValue({ active: false });
      mockApi.createGuess.mockRejectedValue(new Error('Network error'));

      renderWithProviders(<GuessButtons />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /up/i })).toBeEnabled();
      });

      await user.click(screen.getByRole('button', { name: /up/i }));

      await waitFor(() => {
        expect(screen.getByText(/failed to submit guess/i)).toBeInTheDocument();
      });
    });
  });
});
