import { ERROR_CODES } from '@tulpar/contracts';
import { AppError } from './app-error.js';

export class ValidationError extends AppError {
  constructor(details?: unknown, message = 'Validation failed') {
    super(ERROR_CODES.VALIDATION_ERROR, message, 422, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required', code: string = ERROR_CODES.UNAUTHORIZED) {
    super(code, message, 401);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Insufficient permissions') {
    super(ERROR_CODES.FORBIDDEN, message, 403);
  }
}

export class NotFoundError extends AppError {
  constructor(resource = 'Resource') {
    super(ERROR_CODES.NOT_FOUND, `${resource} not found`, 404);
  }
}

export class ConflictError extends AppError {
  constructor(
    code: string = ERROR_CODES.CONFLICT,
    details?: unknown,
    message = 'Resource conflict',
  ) {
    super(code, message, 409, details);
  }
}
