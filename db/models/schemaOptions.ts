import mongoose, { Model, Schema, SchemaOptions } from 'mongoose';

/**
 * Shared Mongoose schema options ensuring clean JSON responses without _id/__v noise
 * while preserving the explicit domain `id` field.
 */
export function createFinSyncSchemaOptions<T = any>(collection: string): SchemaOptions<any> {
  return {
    collection,
    versionKey: false,
    toJSON: {
      transform: (_doc: unknown, ret: Record<string, unknown>) => {
        delete ret._id;
        return ret as T;
      },
    },
    toObject: {
      transform: (_doc: unknown, ret: Record<string, unknown>) => {
        delete ret._id;
        return ret as T;
      },
    },
  };
}

/**
 * Strongly-typed Mongoose model factory preventing `Model<any>` union widening on `.lean()`.
 */
export function getOrCreateModel<T>(name: string, schema: Schema<T>): Model<T> {
  return (mongoose.models[name] as Model<T> | undefined) || mongoose.model<T>(name, schema);
}
