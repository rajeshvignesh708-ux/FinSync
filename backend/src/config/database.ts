import { connectMongoDB, disconnectMongoDB, getMongoStats, isMongoConnected } from '@finsync/db';
import { env } from './env';

export async function initializeDatabase(): Promise<void> {
  await connectMongoDB(env.mongodbUri, env.mongodbDbName);
}

export { disconnectMongoDB, getMongoStats, isMongoConnected };
