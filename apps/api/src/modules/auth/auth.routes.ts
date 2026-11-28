import { authContract } from '@tulpar/contracts';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { requireAuth } from '../../core/auth/guards.js';
import type { AuthController } from './auth.controller.js';

const AUTH_RATE_LIMIT = {
  rateLimit: { max: 20, timeWindow: '1 minute' },
};

export async function registerAuthRoutes(app: FastifyInstance, controller: AuthController) {
  const typed = app.withTypeProvider<ZodTypeProvider>();

  typed.post(
    authContract.register.path,
    { config: AUTH_RATE_LIMIT, schema: { tags: ['Auth'], body: authContract.register.body } },
    controller.register,
  );
  typed.post(
    authContract.login.path,
    { config: AUTH_RATE_LIMIT, schema: { tags: ['Auth'], body: authContract.login.body } },
    controller.login,
  );
  typed.post(
    authContract.socialGoogle.path,
    { config: AUTH_RATE_LIMIT, schema: { tags: ['Auth'], body: authContract.socialGoogle.body } },
    controller.socialGoogle,
  );
  typed.post(
    authContract.socialApple.path,
    { config: AUTH_RATE_LIMIT, schema: { tags: ['Auth'], body: authContract.socialApple.body } },
    controller.socialApple,
  );
  typed.post(
    authContract.anonymous.path,
    { config: AUTH_RATE_LIMIT, schema: { tags: ['Auth'], body: authContract.anonymous.body } },
    controller.anonymous,
  );
  typed.post(
    authContract.linkEmail.path,
    {
      preHandler: [requireAuth],
      schema: { tags: ['Auth'], security: [{ bearerAuth: [] }], body: authContract.linkEmail.body },
    },
    controller.linkEmail,
  );
  typed.post(
    authContract.refresh.path,
    { config: AUTH_RATE_LIMIT, schema: { tags: ['Auth'], body: authContract.refresh.body } },
    controller.refresh,
  );
  typed.post(
    authContract.logout.path,
    { schema: { tags: ['Auth'], body: authContract.logout.body } },
    controller.logout,
  );
  typed.post(
    authContract.logoutAll.path,
    { preHandler: [requireAuth], schema: { tags: ['Auth'], security: [{ bearerAuth: [] }] } },
    controller.logoutAll,
  );
  typed.post(
    authContract.forgotPassword.path,
    { config: AUTH_RATE_LIMIT, schema: { tags: ['Auth'], body: authContract.forgotPassword.body } },
    controller.forgotPassword,
  );
}
