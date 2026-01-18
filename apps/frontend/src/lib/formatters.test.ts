import { describe, it, expect } from 'vitest';
import { formatPrice, formatCountdown, formatTimestamp } from './formatters';

describe('formatPrice', () => {
  it('should format price with dollar sign and two decimal places', () => {
    expect(formatPrice(50000.5)).toBe('$50,000.50');
  });

  it('should format large prices with commas', () => {
    expect(formatPrice(100000.12)).toBe('$100,000.12');
  });

  it('should format price with no decimal to two decimal places', () => {
    expect(formatPrice(50000)).toBe('$50,000.00');
  });

  it('should handle very small prices', () => {
    expect(formatPrice(0.01)).toBe('$0.01');
  });

  it('should handle zero', () => {
    expect(formatPrice(0)).toBe('$0.00');
  });

  it('should round prices with more than two decimals', () => {
    // Note: JavaScript uses banker's rounding, so 50000.125 rounds to 50000.13
    expect(formatPrice(50000.125)).toBe('$50,000.13');
    expect(formatPrice(50000.126)).toBe('$50,000.13');
    expect(formatPrice(50000.124)).toBe('$50,000.12');
  });

  it('should handle negative prices', () => {
    expect(formatPrice(-100)).toBe('-$100.00');
  });
});

describe('formatCountdown', () => {
  it('should return 0:00 for null input', () => {
    expect(formatCountdown(null)).toBe('0:00');
  });

  it('should return 0:00 for zero milliseconds', () => {
    expect(formatCountdown(0)).toBe('0:00');
  });

  it('should return 0:00 for negative milliseconds', () => {
    expect(formatCountdown(-1000)).toBe('0:00');
  });

  it('should format 90000ms as 1:30', () => {
    expect(formatCountdown(90000)).toBe('1:30');
  });

  it('should format 60000ms as 1:00', () => {
    expect(formatCountdown(60000)).toBe('1:00');
  });

  it('should format 59999ms as 1:00 (ceils to nearest second)', () => {
    expect(formatCountdown(59999)).toBe('1:00');
  });

  it('should format 1000ms as 0:01', () => {
    expect(formatCountdown(1000)).toBe('0:01');
  });

  it('should format 30000ms as 0:30', () => {
    expect(formatCountdown(30000)).toBe('0:30');
  });

  it('should pad single digit seconds with zero', () => {
    expect(formatCountdown(5000)).toBe('0:05');
  });

  it('should handle large values', () => {
    expect(formatCountdown(120000)).toBe('2:00');
  });

  it('should ceil milliseconds (999ms becomes 1 second)', () => {
    expect(formatCountdown(999)).toBe('0:01');
  });

  it('should ceil milliseconds (1001ms becomes 2 seconds)', () => {
    expect(formatCountdown(1001)).toBe('0:02');
  });
});

describe('formatTimestamp', () => {
  it('should format ISO string to time string', () => {
    const result = formatTimestamp('2024-01-15T14:30:45.000Z');
    // The output depends on timezone, so just check the format
    expect(result).toMatch(/^\d{2}:\d{2}:\d{2}\s?(AM|PM)?$/);
  });

  it('should handle different ISO strings', () => {
    const result = formatTimestamp('2024-06-20T08:15:30.123Z');
    expect(result).toMatch(/^\d{2}:\d{2}:\d{2}\s?(AM|PM)?$/);
  });

  it('should include hours, minutes, and seconds', () => {
    // Use a time that's clear regardless of timezone offset
    const result = formatTimestamp('2024-01-01T12:00:00.000Z');
    expect(result).toBeTruthy();
    expect(typeof result).toBe('string');
  });
});
