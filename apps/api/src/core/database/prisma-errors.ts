import { ERROR_CODES } from '@tulpar/contracts';
import { Prisma } from '../../generated/prisma/client.js';
import { AppError } from '../errors/app-error.js';
import { ConflictError, NotFoundError } from '../errors/http-errors.js';
import { logger } from '../logger/logger.js';

export function mapPrismaError(error: unknown): unknown {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
    return error;
  }

  switch (error.code) {
    case 'P2002':
      return new ConflictError(ERROR_CODES.UNIQUE_VIOLATION, { target: error.meta?.target });
    case 'P2025':
      return new NotFoundError('Resource');
    case 'P2003':
      return new ConflictError(ERROR_CODES.FOREIGN_KEY_VIOLATION);
    default:
      logger.error({ prismaCode: error.code, meta: error.meta }, error.message);
      return new AppError(ERROR_CODES.INTERNAL_ERROR, 'Database error', 500, undefined, false);
  }
}
