import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { disconnectMongoDB, initializeDatabase } from './config/database';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { optionalAuth } from './middleware/auth';
import apiRouter from './routes';

const app = express();

app.use(
  cors({
    origin: env.corsOrigin === '*' ? true : [env.corsOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));
app.use(optionalAuth);

app.get('/', (_req, res) => {
  res.json({
    name: 'FinSync Backend API',
    status: 'running',
    database: env.mongodbDbName,
    healthEndpoint: '/api/health',
  });
});

app.use('/api', apiRouter);
app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  try {
    await initializeDatabase();
    const server = app.listen(env.port, () => {
      console.log(`[FinSync API] Listening on http://localhost:${env.port}`);
      console.log(`[FinSync API] MongoDB connected: ${env.mongodbUri}`);
      console.log(`[FinSync API] Gemini AI ready: ${Boolean(env.geminiApiKey)} (model: ${env.geminiModel})`);
    });

    const shutdown = async (signal: string) => {
      console.log(`[FinSync API] Received ${signal}, shutting down...`);
      server.close(async () => {
        await disconnectMongoDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[FinSync API] Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
