import { filesContract } from '@tulpar/contracts';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { requireAuth } from '../../core/auth/guards.js';
import { ok } from '../../core/http/response.js';
import type { FilesService } from './files.service.js';

export async function registerFilesRoutes(app: FastifyInstance, service: FilesService) {
  const typed = app.withTypeProvider<ZodTypeProvider>();

  typed.post(
    filesContract.createUploadUrl.path,
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Files'],
        security: [{ bearerAuth: [] }],
        body: filesContract.createUploadUrl.body,
      },
    },
    async (req, reply) => reply.send(ok(await service.createUploadUrl(req.user!.sub, req.body))),
  );

  typed.post(
    filesContract.confirmUpload.path,
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Files'],
        security: [{ bearerAuth: [] }],
        params: filesContract.confirmUpload.params,
      },
    },
    async (req, reply) => reply.send(ok(await service.confirmUpload(req.user!.sub, req.params.id))),
  );

  typed.get(
    filesContract.getDownloadUrl.path,
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Files'],
        security: [{ bearerAuth: [] }],
        params: filesContract.getDownloadUrl.params,
      },
    },
    async (req, reply) =>
      reply.send(ok(await service.getDownloadUrl(req.user!.sub, req.params.id))),
  );
}
