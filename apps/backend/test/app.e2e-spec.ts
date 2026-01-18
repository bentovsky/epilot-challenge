import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

/** Time to wait for WebSocket connection to establish (ms) */
const WEBSOCKET_INIT_DELAY_MS = 2000;

// Response type interfaces for type safety in tests
interface PriceResponse {
  price: number;
  updatedAt: string;
  isReady: boolean;
}

interface GuessResponse {
  id: string;
  direction: string;
  priceAtGuess: string;
  guessedAt: string;
  resolvedAt: string | null;
}

interface ErrorResponse {
  message: string;
}

interface ResolveResponse {
  resolved: boolean;
  remainingMs?: number;
}

describe('BTC Price Game API (e2e)', () => {
  let app: INestApplication<App>;
  let playerCookie: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    // Wait for WebSocket connection to establish
    await new Promise((resolve) =>
      setTimeout(resolve, WEBSOCKET_INIT_DELAY_MS),
    );
  });

  afterAll(async () => {
    await app.close();
  });

  describe('/api/price (GET)', () => {
    it('should return price data', () => {
      return request(app.getHttpServer())
        .get('/api/price')
        .expect(200)
        .expect((res) => {
          const body = res.body as PriceResponse;
          expect(body).toHaveProperty('price');
          expect(body).toHaveProperty('updatedAt');
          expect(body).toHaveProperty('isReady');
          expect(typeof body.price).toBe('number');
        });
    });
  });

  describe('/api/player (GET)', () => {
    it('should create a new player and return session cookie', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/player')
        .expect(200);

      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('score', 0);
      expect(res.body).toHaveProperty('createdAt');

      // Extract cookie for future requests
      const cookies = res.headers['set-cookie'] as unknown as string[];
      playerCookie =
        cookies?.find((c: string) => c.startsWith('player_id=')) ?? '';
      expect(playerCookie).toContain('player_id');
    });

    it('should return existing player with valid cookie', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/player')
        .set('Cookie', playerCookie)
        .expect(200);

      expect(res.body).toHaveProperty('score', 0);
    });

    it('should create new player for invalid UUID cookie', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/player')
        .set('Cookie', 'player_id=invalid-uuid')
        .expect(200);

      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('score', 0);
      // Should set a new valid cookie
      const cookies = res.headers['set-cookie'] as unknown as string[];
      expect(cookies?.some((c: string) => c.startsWith('player_id='))).toBe(
        true,
      );
    });
  });

  describe('/api/guess (POST)', () => {
    it('should reject invalid direction', async () => {
      await request(app.getHttpServer())
        .post('/api/guess')
        .set('Cookie', playerCookie)
        .send({ direction: 'invalid' })
        .expect(400);
    });

    it('should reject missing direction', async () => {
      await request(app.getHttpServer())
        .post('/api/guess')
        .set('Cookie', playerCookie)
        .send({})
        .expect(400);
    });

    it('should create a guess with valid direction', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/guess')
        .set('Cookie', playerCookie)
        .send({ direction: 'up' })
        .expect(201);

      const body = res.body as GuessResponse;
      expect(body).toHaveProperty('id');
      expect(body).toHaveProperty('direction', 'up');
      expect(body).toHaveProperty('priceAtGuess');
      expect(body).toHaveProperty('guessedAt');
      expect(body.resolvedAt).toBeNull();
    });

    it('should reject second guess while one is active', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/guess')
        .set('Cookie', playerCookie)
        .send({ direction: 'down' })
        .expect(400);

      const body = res.body as ErrorResponse;
      expect(body.message).toContain('already have an active guess');
    });
  });

  describe('/api/guess (GET)', () => {
    it('should return active guess', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/guess')
        .set('Cookie', playerCookie)
        .expect(200);

      expect(res.body).toHaveProperty('active', true);
      expect(res.body).toHaveProperty('direction', 'up');
    });

    it('should return inactive when no guess exists', async () => {
      // Create a new player without any guesses
      const playerRes = await request(app.getHttpServer())
        .get('/api/player')
        .expect(200);

      const cookies = playerRes.headers['set-cookie'] as unknown as string[];
      const newPlayerCookie =
        cookies?.find((c: string) => c.startsWith('player_id=')) ?? '';

      const res = await request(app.getHttpServer())
        .get('/api/guess')
        .set('Cookie', newPlayerCookie)
        .expect(200);

      expect(res.body).toHaveProperty('active', false);
    });
  });

  describe('/api/resolve (POST)', () => {
    it('should indicate guess not yet resolvable', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/resolve')
        .set('Cookie', playerCookie)
        .expect(200);

      const body = res.body as ResolveResponse;
      expect(body).toHaveProperty('resolved', false);
      expect(body).toHaveProperty('remainingMs');
      expect(typeof body.remainingMs).toBe('number');
    });

    it('should return resolved false when no active guess', async () => {
      // Create a new player without any guesses
      const playerRes = await request(app.getHttpServer())
        .get('/api/player')
        .expect(200);

      const cookies = playerRes.headers['set-cookie'] as unknown as string[];
      const newPlayerCookie =
        cookies?.find((c: string) => c.startsWith('player_id=')) ?? '';

      const res = await request(app.getHttpServer())
        .post('/api/resolve')
        .set('Cookie', newPlayerCookie)
        .expect(200);

      expect(res.body).toHaveProperty('resolved', false);
    });
  });
});
