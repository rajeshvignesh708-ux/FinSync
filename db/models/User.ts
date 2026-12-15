import { Schema } from 'mongoose';
import { createFinSyncSchemaOptions, getOrCreateModel } from './schemaOptions';

export interface UserDoc {
  id: string;
  name: string;
  email: string;
  password_hash?: string;
  avatar_url?: string;
  phone?: string;
  date_of_birth?: string;
  gender?: string;
  location?: string;
  bio?: string;
  email_verified: boolean;
  active_family_id?: string;
  created_at: string;
  updated_at: string;
}

const UserSchema = new Schema<UserDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    password_hash: { type: String, select: false },
    avatar_url: { type: String, default: '' },
    phone: { type: String, default: '' },
    date_of_birth: { type: String, default: '' },
    gender: { type: String, default: '' },
    location: { type: String, default: '' },
    bio: { type: String, default: '' },
    email_verified: { type: Boolean, default: true },
    active_family_id: { type: String, default: '' },
    created_at: { type: String, required: true },
    updated_at: { type: String, required: true },
  },
  createFinSyncSchemaOptions('users')
);

export const UserModel = getOrCreateModel<UserDoc>('User', UserSchema);
