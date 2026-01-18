import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { PlayerRequest } from '../../types';

export const PlayerId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<PlayerRequest>();
    if (!request.playerId) {
      throw new UnauthorizedException('Player session not found');
    }
    return request.playerId;
  },
);
