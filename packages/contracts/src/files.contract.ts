import { z } from 'zod';
import { envelope } from './common/index.js';

export const CreateUploadUrlBodySchema = z.object({
  purpose: z.enum(['avatar', 'attachment']),
  contentType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  sizeBytes: z
    .number()
    .int()
    .positive()
    .max(5 * 1024 * 1024),
  fileName: z.string().trim().min(1).max(120),
});

export const PresignedUploadResponseSchema = z.object({
  fileId: z.string(),
  uploadUrl: z.string().url(),
  publicUrl: z.string().url(),
  expiresInSeconds: z.number().int().positive(),
});

export const FileIdParamsSchema = z.object({
  id: z.string().min(1),
});

export const FileDtoSchema = z.object({
  id: z.string(),
  key: z.string(),
  url: z.string().url(),
  contentType: z.string(),
  sizeBytes: z.number().int().positive(),
  status: z.enum(['PENDING', 'CONFIRMED']),
});

export const filesContract = {
  createUploadUrl: {
    method: 'POST',
    path: '/api/v1/files/presign',
    body: CreateUploadUrlBodySchema,
    response: envelope(PresignedUploadResponseSchema),
  },
  confirmUpload: {
    method: 'POST',
    path: '/api/v1/files/:id/confirm',
    params: FileIdParamsSchema,
    response: envelope(FileDtoSchema),
  },
  getDownloadUrl: {
    method: 'GET',
    path: '/api/v1/files/:id/url',
    params: FileIdParamsSchema,
    response: envelope(z.object({ url: z.string().url() })),
  },
} as const;
