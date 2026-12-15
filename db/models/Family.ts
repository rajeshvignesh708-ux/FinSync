import { Schema } from 'mongoose';
import { createFinSyncSchemaOptions, getOrCreateModel } from './schemaOptions';

export interface FamilyDoc {
  id: string;
  name: string;
  owner_id: string;
  currency: string;
  timezone: string;
  created_at: string;
  updated_at: string;
}

const FamilySchema = new Schema<FamilyDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    owner_id: { type: String, required: true, index: true },
    currency: { type: String, default: 'INR' },
    timezone: { type: String, default: 'Asia/Kolkata' },
    created_at: { type: String, required: true },
    updated_at: { type: String, required: true },
  },
  createFinSyncSchemaOptions('families')
);

export const FamilyModel = getOrCreateModel<FamilyDoc>('Family', FamilySchema);
