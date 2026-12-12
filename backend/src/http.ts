import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';

export class HttpError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string) {
    super(message);
  }
}

export function isDatabaseError(error: unknown, code: string): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === code;
}

export const notFound: RequestHandler = (_req, _res, next) => {
  next(new HttpError(404, 'NOT_FOUND', 'Resource not found'));
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: { code: error.code, message: error.message } });
  } else if (error instanceof ZodError) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid request', details: error.issues.map(issue => ({ path: issue.path, message: issue.message })) } });
  } else if (error instanceof SyntaxError && 'status' in error && error.status === 400) {
    res.status(400).json({error:{code:'INVALID_JSON',message:'Invalid JSON request'}});
  } else {
    console.error('Unhandled API error', error);
    res.status(500).json({error:{code:'INTERNAL_ERROR',message:'An unexpected error occurred'}});
  }
};
