import type { FastifyReply, FastifyRequest } from 'fastify';
import { ok } from '../../core/http/response.js';
import type { AuthService } from './auth.service.js';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (
    req: FastifyRequest<{
      Body: { email: string; password: string; displayName: string; deviceName?: string };
    }>,
    reply: FastifyReply,
  ) => reply.status(201).send(ok(await this.authService.register(req.body)));

  login = async (
    req: FastifyRequest<{ Body: { email: string; password: string; deviceName?: string } }>,
    reply: FastifyReply,
  ) => reply.send(ok(await this.authService.login(req.body)));

  socialGoogle = async (
    req: FastifyRequest<{ Body: { idToken: string; deviceName?: string } }>,
    reply: FastifyReply,
  ) => reply.send(ok(await this.authService.loginWithGoogle(req.body)));

  socialApple = async (
    req: FastifyRequest<{
      Body: {
        identityToken: string;
        nonce?: string;
        displayName?: string;
        email?: string;
        deviceName?: string;
      };
    }>,
    reply: FastifyReply,
  ) => reply.send(ok(await this.authService.loginWithApple(req.body)));

  anonymous = async (req: FastifyRequest<{ Body: { deviceName?: string } }>, reply: FastifyReply) =>
    reply.status(201).send(ok(await this.authService.loginAnonymously(req.body.deviceName)));

  linkEmail = async (
    req: {
      user?: { sub: string } | null;
      body: { email: string; password: string; displayName: string };
    },
    reply: FastifyReply,
  ) => reply.send(ok({ user: await this.authService.linkEmail(req.user!.sub, req.body) }));

  refresh = async (req: FastifyRequest<{ Body: { refreshToken: string } }>, reply: FastifyReply) =>
    reply.send(ok(await this.authService.refresh(req.body.refreshToken)));

  logout = async (
    req: FastifyRequest<{ Body: { refreshToken?: string } }>,
    reply: FastifyReply,
  ) => {
    await this.authService.logout(req.body.refreshToken);
    return reply.send(ok({ ok: true as const }));
  };

  logoutAll = async (req: FastifyRequest, reply: FastifyReply) => {
    await this.authService.logoutAll(req.user!.sub);
    return reply.send(ok({ ok: true as const }));
  };

  forgotPassword = async (
    req: FastifyRequest<{ Body: { email: string } }>,
    reply: FastifyReply,
  ) => {
    await this.authService.forgotPassword(req.body.email);
    return reply.send(ok({ ok: true as const }));
  };
}
