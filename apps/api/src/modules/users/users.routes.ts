import { usersContract } from '@tulpar/contracts';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { requireAuth } from '../../core/auth/guards.js';
import type { UsersController } from './users.controller.js';

export async function registerUsersRoutes(app: FastifyInstance, controller: UsersController) {
  const typed = app.withTypeProvider<ZodTypeProvider>();

  typed.get(
    usersContract.me.path,
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Users'],
        security: [{ bearerAuth: [] }],
        response: { 200: usersContract.me.response },
      },
    },
    controller.getMe,
  );

  typed.patch(
    usersContract.updateMe.path,
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Users'],
        security: [{ bearerAuth: [] }],
        body: usersContract.updateMe.body,
        response: { 200: usersContract.updateMe.response },
      },
    },
    controller.updateMe,
  );

  typed.delete(
    usersContract.deleteMe.path,
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Users'],
        security: [{ bearerAuth: [] }],
        response: { 200: usersContract.deleteMe.response },
      },
    },
    controller.deleteMe,
  );
}
