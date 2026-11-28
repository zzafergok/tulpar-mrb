import { ERROR_CODES } from '@tulpar/contracts';
import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import { mapPrismaError } from '../database/prisma-errors.js';
import { logger } from '../logger/logger.js';
import { captureApiException } from '../observability/sentry.js';
import { AppError } from './app-error.js';

export function globalErrorHandler(
  rawError: FastifyError | Error,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const mapped = mapPrismaError(rawError);
  const requestId = String(request.id);

  if (mapped instanceof ZodError) {
    return reply.status(422).send({
      success: false,
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Validation failed',
        details: mapped.issues,
      },
      requestId,
    });
  }

  if (mapped instanceof AppError) {
    if (!mapped.isOperational) {
      logger.error({ err: mapped, requestId }, mapped.message);
      captureApiException(mapped, requestId);
    }
    return reply.status(mapped.statusCode).send({
      success: false,
      error: {
        code: mapped.code,
        message: mapped.message,
        details: mapped.details,
      },
      requestId,
    });
  }

  const fastifyErr = rawError as FastifyError;
  if (fastifyErr.validation) {
    return reply.status(422).send({
      success: false,
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Request validation failed',
        details: fastifyErr.validation,
      },
      requestId,
    });
  }

  const statusCode =
    typeof fastifyErr.statusCode === 'number' && fastifyErr.statusCode >= 400
      ? fastifyErr.statusCode
      : 500;

  if (statusCode >= 500) {
    logger.error({ err: rawError, requestId }, 'Unhandled API error');
    captureApiException(rawError, requestId);
  }

  return reply.status(statusCode).send({
    success: false,
    error: {
      code: statusCode >= 500 ? ERROR_CODES.INTERNAL_ERROR : ERROR_CODES.VALIDATION_ERROR,
      message: statusCode >= 500 ? 'Internal server error' : rawError.message,
    },
    requestId,
  });
}
