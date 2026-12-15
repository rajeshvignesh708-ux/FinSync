import { Request, Response } from 'express';
import { getMongoStats } from '../config/database';
import { env } from '../config/env';
import { asyncHandler } from '../middleware/errorHandler';

export const getHealth = asyncHandler(async (_req: Request, res: Response) => {
  const mongo = await getMongoStats();
  res.json({
    status: 'ok',
    service: 'FinSync API',
    timestamp: new Date().toISOString(),
    mongodb: mongo,
    ai: {
      configured: Boolean(env.geminiApiKey),
      model: env.geminiModel,
    },
  });
});
