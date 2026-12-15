import { Schema } from 'mongoose';
import { createFinSyncSchemaOptions, getOrCreateModel } from './schemaOptions';

export interface AccountDoc {
  id: string;
  family_id: string;
  name: string;
  type: string;
  balance: number;
  currency: string;
  account_number_mask?: string;
  is_shared: boolean;
  visibility?: string;
  owner_member_id?: string;
  created_at: string;
}

const AccountSchema = new Schema<AccountDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    family_id: { type: String, required: true, index: true },
    name: { type: String, required: true },
    type: { type: String, required: true },
    balance: { type: Number, required: true, default: 0 },
    currency: { type: String, default: 'INR' },
    account_number_mask: { type: String },
    is_shared: { type: Boolean, default: true },
    visibility: { type: String },
    owner_member_id: { type: String },
    created_at: { type: String, required: true },
  },
  createFinSyncSchemaOptions('accounts')
);

export const AccountModel = getOrCreateModel<AccountDoc>('Account', AccountSchema);
