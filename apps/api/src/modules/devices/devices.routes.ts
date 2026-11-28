import { devicesContract } from '@tulpar/contracts';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { requireAuth } from '../../core/auth/guards.js';
import { ok } from '../../core/http/response.js';
import type { DevicesService } from './devices.service.js';

export async function registerDevicesRoutes(app: FastifyInstance, service: DevicesService) {
  const typed = app.withTypeProvider<ZodTypeProvider>();

  typed.post(
    devicesContract.register.path,
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Devices'],
        security: [{ bearerAuth: [] }],
        body: devicesContract.register.body,
      },
    },
    async (req, reply) => reply.send(ok(await service.register(req.user!.sub, req.body))),
  );

  typed.delete(
    devicesContract.unregister.path,
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Devices'],
        security: [{ bearerAuth: [] }],
        body: devicesContract.unregister.body,
      },
    },
    async (req, reply) => {
      await service.unregister(req.user!.sub, req.body.pushToken);
      return reply.send(ok({ ok: true as const }));
    },
  );
}
