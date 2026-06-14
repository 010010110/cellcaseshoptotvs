import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export const requestContextMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const requestId = String(req.headers['x-request-id'] ?? randomUUID());
  const correlationId = String(req.headers['x-correlation-id'] ?? requestId);

  req.headers['x-request-id'] = requestId;
  req.headers['x-correlation-id'] = correlationId;

  res.setHeader('x-request-id', requestId);
  res.setHeader('x-correlation-id', correlationId);

  next();
};
