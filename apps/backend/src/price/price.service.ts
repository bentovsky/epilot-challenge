import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import WebSocket from 'ws';
import { PriceData } from '../types';

const BINANCE_WS_URL = 'wss://stream.binance.com:9443/ws/btcusdt@trade';
const BINANCE_REST_URL =
  'https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT';
const RECONNECT_DELAY_MS = 5000;
/** Fallback to REST API if WebSocket disconnected for this duration */
const REST_FALLBACK_THRESHOLD_MS = 10_000;
/** Interval for REST fallback polling when WebSocket is disconnected */
const REST_FALLBACK_INTERVAL_MS = 5000;

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

@Injectable()
export class PriceService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PriceService.name);
  private ws: WebSocket | null = null;
  private currentPrice: number = 0;
  private lastUpdated: Date = new Date();
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private priceReceived: boolean = false;
  /** Tracks whether WebSocket is currently connected */
  private isWsConnected: boolean = false;
  /** Timestamp when WebSocket was last disconnected */
  private wsDisconnectedAt: number | null = null;
  /** Interval for REST fallback polling */
  private restFallbackInterval: NodeJS.Timeout | null = null;

  onModuleInit(): void {
    this.connectToBinance();
  }

  onModuleDestroy(): void {
    this.disconnect();
  }

  /**
   * Check if the price service has received valid price data.
   * Returns false until the first valid price is received from WebSocket.
   */
  isReady(): boolean {
    return this.priceReceived && this.currentPrice > 0;
  }

  getPrice(): PriceData {
    return {
      price: this.currentPrice,
      updatedAt: this.lastUpdated,
      isReady: this.priceReceived,
    };
  }

  private connectToBinance(): void {
    this.logger.log('Connecting to Binance WebSocket...');

    try {
      this.ws = new WebSocket(BINANCE_WS_URL);

      this.ws.on('open', () => {
        this.logger.log('Connected to Binance WebSocket');
        this.isWsConnected = true;
        this.wsDisconnectedAt = null;
        this.stopRestFallback();
      });

      this.ws.on('message', (data: WebSocket.Data) => {
        this.handleMessage(data);
      });

      this.ws.on('close', () => {
        this.logger.warn('Binance WebSocket connection closed');
        this.isWsConnected = false;
        this.wsDisconnectedAt = Date.now();
        this.startRestFallback();
        this.scheduleReconnect();
      });

      this.ws.on('error', (error: Error) => {
        this.logger.error(`Binance WebSocket error: ${error.message}`);
      });
    } catch (error) {
      this.logger.error(
        `Failed to connect to Binance: ${getErrorMessage(error)}`,
      );
      this.scheduleReconnect();
    }
  }

  private handleMessage(data: WebSocket.Data): void {
    try {
      const dataString =
        typeof data === 'string'
          ? data
          : Buffer.from(data as Buffer).toString();

      const parsed = this.parseTradeMessage(dataString);
      if (parsed === null) {
        return;
      }

      this.currentPrice = parsed.price;
      this.lastUpdated = new Date();
      this.priceReceived = true;
    } catch (error) {
      this.logger.error(
        `Failed to parse trade data: ${getErrorMessage(error)}`,
      );
    }
  }

  /**
   * Parse and validate trade message from Binance WebSocket.
   * Returns null if the message is invalid or price is not a valid positive number.
   */
  private parseTradeMessage(data: string): { price: number } | null {
    try {
      const trade = JSON.parse(data) as unknown;

      // Validate structure has 'p' property
      if (
        typeof trade !== 'object' ||
        trade === null ||
        !('p' in trade) ||
        typeof (trade as { p: unknown }).p !== 'string'
      ) {
        this.logger.warn('Invalid trade message structure');
        return null;
      }

      const price = parseFloat((trade as { p: string }).p);

      // Validate price is a valid positive number
      if (isNaN(price) || price <= 0) {
        this.logger.warn(`Invalid price value: ${(trade as { p: string }).p}`);
        return null;
      }

      return { price };
    } catch {
      return null;
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimeout) {
      return;
    }

    this.logger.log(`Scheduling reconnect in ${RECONNECT_DELAY_MS}ms...`);
    this.reconnectTimeout = setTimeout(() => {
      this.reconnectTimeout = null;
      this.connectToBinance();
    }, RECONNECT_DELAY_MS);
  }

  private disconnect(): void {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    this.stopRestFallback();

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  /**
   * Start REST fallback polling when WebSocket is disconnected for too long.
   * Only starts polling after REST_FALLBACK_THRESHOLD_MS has passed.
   */
  private startRestFallback(): void {
    if (this.restFallbackInterval) {
      return;
    }

    // Delay the start of REST fallback until threshold is met
    setTimeout(() => {
      // Check if WebSocket reconnected during the delay
      if (this.isWsConnected || this.restFallbackInterval) {
        return;
      }

      this.logger.log('Starting REST fallback for price data');
      void this.fetchPriceFromRest();

      this.restFallbackInterval = setInterval(() => {
        if (this.isWsConnected) {
          this.stopRestFallback();
          return;
        }
        void this.fetchPriceFromRest();
      }, REST_FALLBACK_INTERVAL_MS);
    }, REST_FALLBACK_THRESHOLD_MS);
  }

  /**
   * Stop REST fallback polling (called when WebSocket reconnects).
   */
  private stopRestFallback(): void {
    if (this.restFallbackInterval) {
      clearInterval(this.restFallbackInterval);
      this.restFallbackInterval = null;
      this.logger.log('Stopped REST fallback (WebSocket reconnected)');
    }
  }

  /**
   * Fetch price from Binance REST API as fallback.
   * Only updates price if WebSocket is still disconnected.
   */
  private async fetchPriceFromRest(): Promise<void> {
    try {
      const response = await fetch(BINANCE_REST_URL);
      if (!response.ok) {
        this.logger.warn(
          `REST fallback failed: HTTP ${response.status} ${response.statusText}`,
        );
        return;
      }

      const data = (await response.json()) as unknown;

      if (
        typeof data !== 'object' ||
        data === null ||
        !('price' in data) ||
        typeof (data as { price: unknown }).price !== 'string'
      ) {
        this.logger.warn('REST fallback: Invalid response structure');
        return;
      }

      const price = parseFloat((data as { price: string }).price);

      if (isNaN(price) || price <= 0) {
        this.logger.warn(`REST fallback: Invalid price value`);
        return;
      }

      // Only update if WebSocket is still disconnected
      if (!this.isWsConnected) {
        this.currentPrice = price;
        this.lastUpdated = new Date();
        this.priceReceived = true;
        this.logger.debug(`REST fallback price: ${price}`);
      }
    } catch (error) {
      this.logger.error(`REST fallback error: ${getErrorMessage(error)}`);
    }
  }
}
