import { Test, TestingModule } from '@nestjs/testing';
import { PlayerService } from './player.service';
import { PrismaService } from '../prisma';

type MockPrismaService = {
  player: {
    create: jest.Mock;
    findUnique: jest.Mock;
  };
};

describe('PlayerService', () => {
  let service: PlayerService;
  let prismaService: MockPrismaService;

  const mockPlayerId = '123e4567-e89b-12d3-a456-426614174000';
  const mockPlayer = {
    id: mockPlayerId,
    score: 0,
    createdAt: new Date(),
  };

  beforeEach(async () => {
    const mockPrisma: MockPrismaService = {
      player: {
        create: jest.fn(),
        findUnique: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PlayerService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<PlayerService>(PlayerService);
    prismaService = module.get(PrismaService);
  });

  describe('create', () => {
    it('should create a new player with default values', async () => {
      prismaService.player.create.mockResolvedValue(mockPlayer);

      const result = await service.create();

      expect(prismaService.player.create).toHaveBeenCalledWith({
        data: {},
      });
      expect(result).toEqual(mockPlayer);
    });

    it('should return the created player', async () => {
      const newPlayer = { ...mockPlayer, id: 'new-id' };
      prismaService.player.create.mockResolvedValue(newPlayer);

      const result = await service.create();

      expect(result.id).toBe('new-id');
      expect(result.score).toBe(0);
    });

    it('should propagate database errors', async () => {
      prismaService.player.create.mockRejectedValue(new Error('DB error'));

      await expect(service.create()).rejects.toThrow('DB error');
    });
  });

  describe('findById', () => {
    it('should return player when found', async () => {
      prismaService.player.findUnique.mockResolvedValue(mockPlayer);

      const result = await service.findById(mockPlayerId);

      expect(prismaService.player.findUnique).toHaveBeenCalledWith({
        where: { id: mockPlayerId },
      });
      expect(result).toEqual(mockPlayer);
    });

    it('should return null when player not found', async () => {
      prismaService.player.findUnique.mockResolvedValue(null);

      const result = await service.findById('nonexistent-id');

      expect(result).toBeNull();
    });

    it('should query with correct id', async () => {
      const testId = 'test-uuid-12345';
      prismaService.player.findUnique.mockResolvedValue(null);

      await service.findById(testId);

      expect(prismaService.player.findUnique).toHaveBeenCalledWith({
        where: { id: testId },
      });
    });

    it('should propagate database errors', async () => {
      prismaService.player.findUnique.mockRejectedValue(
        new Error('Connection failed'),
      );

      await expect(service.findById(mockPlayerId)).rejects.toThrow(
        'Connection failed',
      );
    });
  });
});
