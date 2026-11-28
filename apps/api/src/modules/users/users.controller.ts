import type { UpdateMeBody } from '@tulpar/contracts';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { ok } from '../../core/http/response.js';
import type { UsersService } from './users.service.js';

export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  getMe = async (req: FastifyRequest, reply: FastifyReply) => {
    const data = await this.usersService.getMe(req.user!.sub);
    return reply.send(ok(data));
  };

  updateMe = async (
    req: { user?: { sub: string } | null; body: UpdateMeBody },
    reply: FastifyReply,
  ) => {
    const data = await this.usersService.updateMe(req.user!.sub, req.body);
    return reply.send(ok(data));
  };

  deleteMe = async (req: FastifyRequest, reply: FastifyReply) => {
    await this.usersService.deleteMe(req.user!.sub);
    return reply.send(ok({ ok: true as const }));
  };
}
