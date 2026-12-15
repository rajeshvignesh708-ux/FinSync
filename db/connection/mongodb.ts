import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Load environment variables from workspace root .env if present.
 */
export function loadDatabaseEnv(): void {
  const candidateEnvPaths = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(__dirname, '../../.env'),
    path.resolve(__dirname, '../../../.env'),
  ];

  for (const envPath of candidateEnvPaths) {
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath });
      break;
    }
  }
}

loadDatabaseEnv();

export const DEFAULT_MONGODB_URI = 'mongodb://localhost:27017/FinSync';
export const DEFAULT_MONGODB_DB_NAME = 'FinSync';

export function getMongoConfig() {
  const uri = process.env.MONGODB_URI?.trim() || DEFAULT_MONGODB_URI;
  const dbName = process.env.MONGODB_DB_NAME?.trim() || DEFAULT_MONGODB_DB_NAME;
  return { uri, dbName };
}

let connectionPromise: Promise<typeof mongoose> | null = null;

/**
 * Establish and reuse a single Mongoose connection to the FinSync MongoDB database.
 */
export async function connectMongoDB(customUri?: string, customDbName?: string): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  const { uri, dbName } = getMongoConfig();
  const targetUri = customUri || uri;
  const targetDbName = customDbName || dbName;

  connectionPromise = mongoose
    .connect(targetUri, {
      dbName: targetDbName,
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 10,
    })
    .then((conn) => {
      console.log(`[MongoDB] Connected to ${targetUri} (Database: ${conn.connection.name})`);
      return conn;
    })
    .catch((err) => {
      connectionPromise = null;
      console.error(`[MongoDB] Connection failed (${targetUri}):`, err.message);
      throw err;
    });

  return connectionPromise;
}

/**
 * Gracefully close the active Mongoose connection.
 */
export async function disconnectMongoDB(): Promise<void> {
  connectionPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log('[MongoDB] Disconnected cleanly.');
  }
}

export function isMongoConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

/**
 * Inspect live MongoDB server info and collection document counts for FinSync.
 */
export async function getMongoStats() {
  await connectMongoDB();
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error('MongoDB database handle unavailable');
  }

  const admin = db.admin();
  const buildInfo = await admin.command({ buildInfo: 1 });
  const collectionsInfo = await db.listCollections().toArray();

  const collections = await Promise.all(
    collectionsInfo
      .map((c) => c.name)
      .sort()
      .map(async (name) => ({
        name,
        count: await db.collection(name).countDocuments(),
      }))
  );

  return {
    connected: true,
    host: `${mongoose.connection.host}:${mongoose.connection.port}`,
    database: db.databaseName,
    mongoVersion: buildInfo.version as string,
    collectionsCount: collections.length,
    collections,
  };
}
