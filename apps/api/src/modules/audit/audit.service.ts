import { requestContext } from '../../core/context/request-context.js';
import type { AuditRepository } from './audit.repository.js';

export class AuditService {
  constructor(private readonly auditRepository: AuditRepository) {}

  async log(params: {
    userId?: string;
    action: string;
    entity: string;
    entityId?: string;
    metadata?: unknown;
  }) {
    return this.auditRepository.create({
      ...params,
      requestId: requestContext.getRequestId(),
    });
  }
}
