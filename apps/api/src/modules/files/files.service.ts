import crypto from 'node:crypto';
import { NotFoundError } from '../../core/errors/http-errors.js';
import type { StorageService } from '../../core/storage/storage.service.js';
import type { FilesRepository } from './files.repository.js';

export class FilesService {
  constructor(
    private readonly filesRepository: FilesRepository,
    private readonly storageService: StorageService,
  ) {}

  async createUploadUrl(
    userId: string,
    input: {
      purpose: 'avatar' | 'attachment';
      contentType: string;
      sizeBytes: number;
      fileName: string;
    },
  ) {
    const safeName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `users/${userId}/${input.purpose}/${crypto.randomUUID()}-${safeName}`;
    const expiresInSeconds = 300;
    const uploadUrl = await this.storageService.createPresignedUploadUrl({
      key,
      contentType: input.contentType,
      contentLength: input.sizeBytes,
      expiresInSeconds,
    });
    const publicUrl = this.storageService.getPublicUrl(key);

    const file = await this.filesRepository.createPending({
      userId,
      key,
      url: publicUrl,
      purpose: input.purpose,
      contentType: input.contentType,
      sizeBytes: input.sizeBytes,
    });

    return {
      fileId: file.id,
      uploadUrl,
      publicUrl,
      expiresInSeconds,
    };
  }

  async confirmUpload(userId: string, fileId: string) {
    const confirmed = await this.filesRepository.confirmOwned(userId, fileId);
    if (!confirmed) throw new NotFoundError('File');

    return {
      id: confirmed.id,
      key: confirmed.key,
      url: confirmed.url,
      contentType: confirmed.contentType,
      sizeBytes: confirmed.sizeBytes,
      status: confirmed.status as 'PENDING' | 'CONFIRMED',
    };
  }

  async getDownloadUrl(userId: string, fileId: string): Promise<{ url: string }> {
    const file = await this.filesRepository.findOwnedById(userId, fileId);
    if (!file) throw new NotFoundError('File');
    const url = await this.storageService.createPresignedDownloadUrl(file.key);
    return { url };
  }
}
