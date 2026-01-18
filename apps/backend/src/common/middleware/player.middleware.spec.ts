import { Test, TestingModule } from '@nestjs/testing';
import { Response, NextFunction } from 'express';
import { PlayerMiddleware } from './player.middleware';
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

    it('should create new player when cookie is not a valid UUID format', async () => {
      mockRequest.cookies = { player_id: 'not-a-uuid' };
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

    it('should create new player when cookie is empty string', async () => {
      mockRequest.cookies = { player_id: '' };
      const newPlayer = { ...mockPlayer, id: 'new-player-id' };
      playerService.create.mockResolvedValue(newPlayer);

      await middleware.use(
        mockRequest as PlayerRequest,
        mockResponse as Response,
        mockNext,
      );

      expect(playerService.create).toHaveBeenCalled();
    });

    it('should create new player when cookie is a number', async () => {
      mockRequest.cookies = { player_id: 12345 as unknown as string };
      const newPlayer = { ...mockPlayer, id: 'new-player-id' };
      playerService.create.mockResolvedValue(newPlayer);

      await middleware.use(
        mockRequest as PlayerRequest,
        mockResponse as Response,
        mockNext,
      );

      expect(playerService.create).toHaveBeenCalled();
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
    it('should accept valid UUID v4', async () => {
      const validV4 = '550e8400-e29b-41d4-a716-446655440000';
      mockRequest.cookies = { player_id: validV4 };
      playerService.findById.mockResolvedValue({ ...mockPlayer, id: validV4 });

      await middleware.use(
        mockRequest as PlayerRequest,
        mockResponse as Response,
        mockNext,
      );

      expect(playerService.findById).toHaveBeenCalledWith(validV4);
    });

    it('should reject UUID v1 (not v4)', async () => {
      // UUID v1 has a different format in the third group
      const uuidV1 = '550e8400-e29b-11d4-a716-446655440000';
      mockRequest.cookies = { player_id: uuidV1 };
      const newPlayer = { ...mockPlayer, id: 'new-player-id' };
      playerService.create.mockResolvedValue(newPlayer);

      await middleware.use(
        mockRequest as PlayerRequest,
        mockResponse as Response,
        mockNext,
      );

      // Should not query DB with invalid UUID
      expect(playerService.findById).not.toHaveBeenCalled();
      expect(playerService.create).toHaveBeenCalled();
    });

    it('should reject malformed UUID', async () => {
      mockRequest.cookies = { player_id: '123-456-789' };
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

    it('should handle case-insensitive UUID', async () => {
      const upperCaseUuid = '123E4567-E89B-42D3-A456-426614174000';
      mockRequest.cookies = { player_id: upperCaseUuid };
      playerService.findById.mockResolvedValue({
        ...mockPlayer,
        id: upperCaseUuid,
      });

      await middleware.use(
        mockRequest as PlayerRequest,
        mockResponse as Response,
        mockNext,
      );

      expect(playerService.findById).toHaveBeenCalledWith(upperCaseUuid);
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
