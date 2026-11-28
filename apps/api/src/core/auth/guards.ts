import type { UserRole } from '@tulpar/contracts';
import type { FastifyRequest } from 'fastify';
import { ForbiddenError, UnauthorizedError } from '../errors/http-errors.js';
import { hasPermission, type Permission } from './rbac.js';

export async function requireAuth(request: FastifyRequest): Promise<void> {
  if (!request.user) {
    throw new UnauthorizedError();
  }
}

export function requireRole(role: UserRole) {
  return async (request: FastifyRequest): Promise<void> => {
    if (!request.user) {
      throw new UnauthorizedError();
    }
    if (request.user.role !== role) {
      throw new ForbiddenError();
    }
  };
}

export function requirePermission(permission: Permission) {
  return async (request: FastifyRequest): Promise<void> => {
    if (!request.user) {
      throw new UnauthorizedError();
    }
    if (!hasPermission(request.user.role, permission)) {
      throw new ForbiddenError();
    }
  };
}
