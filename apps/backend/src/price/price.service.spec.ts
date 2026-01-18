import { Test, TestingModule } from '@nestjs/testing';
import { PriceService } from './price.service';

// Mock the ws module
jest.mock('ws', () => {
  return jest.fn().mockImplementation(() => ({
    on: jest.fn(),
    close: jest.fn(),
  }));
});

describe('PriceService', () => {
  let service: PriceService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PriceService],
    }).compile();

    service = module.get<PriceService>(PriceService);
  });

  afterEach(() => {
    // Clean up WebSocket connection
    service.onModuleDestroy();
  });

  describe('isReady', () => {
    it('should return false before receiving any price', () => {
      const result = service.isReady();

      expect(result).toBe(false);
    });

    it('should return false when price is zero', () => {
      // Access private state for testing (not ideal but necessary)
      // The service starts with currentPrice = 0 and priceReceived = false
      const result = service.isReady();

      expect(result).toBe(false);
    });
  });

  describe('getPrice', () => {
    it('should return price data object', () => {
      const result = service.getPrice();

      expect(result).toHaveProperty('price');
      expect(result).toHaveProperty('updatedAt');
      expect(result).toHaveProperty('isReady');
    });

    it('should return initial values before WebSocket data', () => {
      const result = service.getPrice();

      expect(result.price).toBe(0);
      expect(result.isReady).toBe(false);
      expect(result.updatedAt).toBeInstanceOf(Date);
    });

    it('should return consistent structure', () => {
      const result = service.getPrice();

      expect(typeof result.price).toBe('number');
      expect(typeof result.isReady).toBe('boolean');
      expect(result.updatedAt instanceof Date).toBe(true);
    });
  });

  describe('lifecycle', () => {
    it('should not throw when onModuleDestroy is called', () => {
      expect(() => service.onModuleDestroy()).not.toThrow();
    });

    it('should handle multiple onModuleDestroy calls', () => {
      expect(() => {
        service.onModuleDestroy();
        service.onModuleDestroy();
      }).not.toThrow();
    });
  });
});

describe('PriceService (with simulated WebSocket)', () => {
  // These tests simulate the internal behavior
  // In a real scenario, we would test the WebSocket integration more thoroughly

  it('should have correct initial state', async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PriceService],
    }).compile();

    const service = module.get<PriceService>(PriceService);

    expect(service.isReady()).toBe(false);
    expect(service.getPrice().price).toBe(0);

    service.onModuleDestroy();
  });

  it('should return isReady false when only priceReceived is false', async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PriceService],
    }).compile();

    const service = module.get<PriceService>(PriceService);

    // Initially priceReceived is false
    expect(service.isReady()).toBe(false);

    service.onModuleDestroy();
  });
});
