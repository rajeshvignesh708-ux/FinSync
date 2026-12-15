import { Schema } from 'mongoose';
import { createFinSyncSchemaOptions, getOrCreateModel } from './schemaOptions';

export interface AllowanceConfigDoc {
  id: string;
  family_id: string;
  member_id: string;
  member_name: string;
  period: 'weekly' | 'monthly';
  base_allowance: number;
  savings_percentage: number;
  auto_disburse: boolean;
  bonus_balance: number;
  next_disbursement_date: string;
  created_at: string;
}

const AllowanceConfigSchema = new Schema<AllowanceConfigDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    family_id: { type: String, required: true, index: true },
    member_id: { type: String, required: true },
    member_name: { type: String, required: true },
    period: { type: String, enum: ['weekly', 'monthly'], default: 'monthly' },
    base_allowance: { type: Number, required: true },
    savings_percentage: { type: Number, default: 20 },
    auto_disburse: { type: Boolean, default: true },
    bonus_balance: { type: Number, default: 0 },
    next_disbursement_date: { type: String, required: true },
    created_at: { type: String, required: true },
  },
  createFinSyncSchemaOptions('allowances')
);

export const AllowanceConfigModel = getOrCreateModel<AllowanceConfigDoc>(
  'AllowanceConfig',
  AllowanceConfigSchema
);
