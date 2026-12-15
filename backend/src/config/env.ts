import { loadDatabaseEnv, getMongoConfig } from '@finsync/db';

loadDatabaseEnv();

const mongoConfig = getMongoConfig();

export const env = {
  port: Number(process.env.PORT || 5000),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || 'finsync-local-dev-jwt-secret-2026',
  mongodbUri: mongoConfig.uri,
  mongodbDbName: mongoConfig.dbName,
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() || '',
  geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite',
};
