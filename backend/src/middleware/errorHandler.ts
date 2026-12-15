import { NextFunction, Request, Response } from 'express';

export type AsyncRouteHandler = (req: Request, res: Response, next: NextFunction) => Promise<void>;

export function asyncHandler(fn: AsyncRouteHandler) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `API route not found: ${req.method} ${req.originalUrl}`,
    },
  });
}

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  const status = typeof err?.status === 'number' ? err.status : 500;
  const code = err?.code || 'INTERNAL_SERVER_ERROR';
  const message = err?.message || 'An unexpected server error occurred.';

  if (status >= 500) {
    console.error('[API Error]', err);
  }

  res.status(status).json({
    error: {
      code,
      message,
    },
  });
}
