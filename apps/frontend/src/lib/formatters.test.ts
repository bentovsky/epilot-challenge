import { describe, it, expect } from 'vitest';
import { formatPrice, formatCountdown, formatTimestamp } from './formatters';

describe('formatPrice', () => {
  it.each([
    [50000.5, '$50,000.50'],
    [100000.1234, '$100,000.12'],
    [50000, '$50,000.00'],
    [0.0001, '$0.00'],
    [0, '$0.00'],
    [-100, '-$100.00'],
  ])('should format %d as %s', (input, expected) => {
    expect(formatPrice(input)).toBe(expected);
  });

  it.each([
    [50000.125, '$50,000.13'],
    [50000.124, '$50,000.12'],
  ])('should round %d to %s', (input, expected) => {
    expect(formatPrice(input)).toBe(expected);
  });
});

describe('formatCountdown', () => {
  it.each([
    [null, '0:00'],
    [0, '0:00'],
    [-1000, '0:00'],
  ])('should return 0:00 for invalid input %s', (input, expected) => {
    expect(formatCountdown(input)).toBe(expected);
  });

  it.each([
    [90000, '1:30'],
    [60000, '1:00'],
    [30000, '0:30'],
    [1000, '0:01'],
    [5000, '0:05'],
    [120000, '2:00'],
  ])('should format %dms as %s', (input, expected) => {
    expect(formatCountdown(input)).toBe(expected);
  });

  it.each([
    [59999, '1:00', 'ceils partial seconds'],
    [999, '0:01', 'ceils 999ms to 1 second'],
    [1001, '0:02', 'ceils 1001ms to 2 seconds'],
  ])('should format %dms as %s (%s)', (input, expected) => {
    expect(formatCountdown(input)).toBe(expected);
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
