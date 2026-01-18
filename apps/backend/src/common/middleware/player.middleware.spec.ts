import { Test, TestingModule } from '@nestjs/testing';
import { Response, NextFunction } from 'express';
import { PlayerMiddleware, clearPlayerExistsCache } from './player.middleware';
import { PlayerService } from '../../player';
import type { PlayerRequest } from '../../types';

type MockPlayerService = {
  findById: jest.Mock;
  create: jest.Mock;
};

describe('PlayerMiddleware', () => {
  let middleware: PlayerMiddleware;
  let playerService: MockPlayerService;
  let mockRequest: Partial<PlayerRequest>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;

  // Valid UUID v4: 3rd group starts with 4, 4th group starts with 8/9/a/b
  const validUuid = '123e4567-e89b-42d3-a456-426614174000';
  const mockPlayer = {
    id: validUuid,
    score: 5,
    createdAt: new Date(),
  };

  beforeEach(async () => {
    // Clear the cache before each test to ensure isolation
    clearPlayerExistsCache();

    const mockPlayerService: MockPlayerService = {
      findById: jest.fn(),
      create: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PlayerMiddleware,
        { provide: PlayerService, useValue: mockPlayerService },
      ],
    }).compile();

    middleware = module.get<PlayerMiddleware>(PlayerMiddleware);
    playerService = module.get(PlayerService);

    mockRequest = {
      cookies: {},
    };

    mockResponse = {
      cookie: jest.fn(),
    };

    mockNext = jest.fn();
  });

  describe('valid UUID cookie + player exists', () => {
    it('should use existing session when valid cookie and player exists', async () => {
      mockRequest.cookies = { player_id: validUuid };
      playerService.findById.mockResolvedValue(mockPlayer);

      await middleware.use(
        mockRequest as PlayerRequest,
        mockResponse as Response,
        mockNext,
      );

      expect(playerService.findById).toHaveBeenCalledWith(validUuid);
      expect(playerService.create).not.toHaveBeenCalled();
      expect(mockResponse.cookie).not.toHaveBeenCalled();
      expect(mockRequest.playerId).toBe(validUuid);
      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('invalid/missing cookie', () => {
    it('should create new player when no cookie present', async () => {
      mockRequest.cookies = {};
      const newPlayer = { ...mockPlayer, id: 'new-player-id' };
      playerService.create.mockResolvedValue(newPlayer);

      await middleware.use(
        mockRequest as PlayerRequest,
        mockResponse as Response,
        mockNext,
      );

      expect(playerService.findById).not.toHaveBeenCalled();
      expect(playerService.create).toHaveBeenCalled();
      expect(mockResponse.cookie).toHaveBeenCalledWith(
        'player_id',
        'new-player-id',
        expect.objectContaining({
          httpOnly: true,
          sameSite: 'lax',
        }),
      );
      expect(mockRequest.playerId).toBe('new-player-id');
      expect(mockNext).toHaveBeenCalled();
    });

    it.each([
      ['not a valid UUID format', { player_id: 'not-a-uuid' }],
      ['empty string', { player_id: '' }],
      ['a number', { player_id: 12345 as unknown as string }],
    ])('should create new player when cookie is %s', async (_desc, cookies) => {
      mockRequest.cookies = cookies;
      const newPlayer = { ...mockPlayer, id: 'new-player-id' };
      playerService.create.mockResolvedValue(newPlayer);

      await middleware.use(
        mockRequest as PlayerRequest,
        mockResponse as Response,
        mockNext,
      );

      expect(playerService.findById).not.toHaveBeenCalled();
      expect(playerService.create).toHaveBeenCalled();
      expect(mockRequest.playerId).toBe('new-player-id');
    });
  });

  describe('valid UUID but player not in DB', () => {
    it('should create new player when UUID is valid but player does not exist', async () => {
      mockRequest.cookies = { player_id: validUuid };
      playerService.findById.mockResolvedValue(null);
      const newPlayer = { ...mockPlayer, id: 'new-player-id' };
      playerService.create.mockResolvedValue(newPlayer);

      await middleware.use(
        mockRequest as PlayerRequest,
        mockResponse as Response,
        mockNext,
      );

      expect(playerService.findById).toHaveBeenCalledWith(validUuid);
      expect(playerService.create).toHaveBeenCalled();
      expect(mockResponse.cookie).toHaveBeenCalled();
      expect(mockRequest.playerId).toBe('new-player-id');
      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('UUID validation', () => {
    it.each([
      ['lowercase UUID v4', '550e8400-e29b-41d4-a716-446655440000'],
      ['uppercase UUID v4', '123E4567-E89B-42D3-A456-426614174000'],
    ])('should accept valid %s', async (_desc, uuid) => {
      mockRequest.cookies = { player_id: uuid };
      playerService.findById.mockResolvedValue({ ...mockPlayer, id: uuid });

      await middleware.use(
        mockRequest as PlayerRequest,
        mockResponse as Response,
        mockNext,
      );

      expect(playerService.findById).toHaveBeenCalledWith(uuid);
    });

    it.each([
      ['UUID v1 (not v4)', '550e8400-e29b-11d4-a716-446655440000'],
      ['malformed UUID', '123-456-789'],
    ])('should reject %s', async (_desc, uuid) => {
      mockRequest.cookies = { player_id: uuid };
      const newPlayer = { ...mockPlayer, id: 'new-player-id' };
      playerService.create.mockResolvedValue(newPlayer);

      await middleware.use(
        mockRequest as PlayerRequest,
        mockResponse as Response,
        mockNext,
      );

      expect(playerService.findById).not.toHaveBeenCalled();
      expect(playerService.create).toHaveBeenCalled();
    });
  });

  describe('cookie options', () => {
    it('should set cookie with correct options', async () => {
      mockRequest.cookies = {};
      const newPlayer = { ...mockPlayer, id: 'new-player-id' };
      playerService.create.mockResolvedValue(newPlayer);

      await middleware.use(
        mockRequest as PlayerRequest,
        mockResponse as Response,
        mockNext,
      );

      expect(mockResponse.cookie).toHaveBeenCalledWith(
        'player_id',
        'new-player-id',
        expect.objectContaining({
          httpOnly: true,
          sameSite: 'lax',
          maxAge: 365 * 24 * 60 * 60 * 1000, // 1 year
        }),
      );
    });
  });
});
