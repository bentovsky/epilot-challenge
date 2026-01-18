import { Injectable } from '@nestjs/common';
import { Player } from '@prisma/client';
import { PrismaService } from '../prisma';

@Injectable()
export class PlayerService {
  constructor(private readonly prisma: PrismaService) {}

  async create(): Promise<Player> {
    return this.prisma.player.create({
      data: {},
    });
  }

  async findById(id: string): Promise<Player | null> {
    return this.prisma.player.findUnique({
      where: { id },
    });
  }
}
