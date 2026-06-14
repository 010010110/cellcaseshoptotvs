import type { NextFunction, Request, Response } from 'express';
import { logger } from '../../observability/logger';
import { HttpError } from '../../shared/http-errors';

export const errorHandlerMiddleware = (
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  const requestId = String(req.headers['x-request-id'] ?? 'unknown');
  const correlationId = String(req.headers['x-correlation-id'] ?? 'unknown');

  if (error instanceof HttpError) {
    logger.warn({
      requestId,
      correlationId,
      code: error.code,
      message: error.message,
      path: req.path,
    }, 'Request failed with business error');

    res.status(error.statusCode).json({
      error: {
        code: error.code,
        message: error.message,
      },
      requestId,
      correlationId,
    });
    return;
  }

  logger.error({
    requestId,
    correlationId,
    path: req.path,
    error,
  }, 'Unexpected error');

  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
    },
    requestId,
    correlationId,
  });
};
