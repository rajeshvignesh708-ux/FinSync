import { Schema } from 'mongoose';
import { createFinSyncSchemaOptions, getOrCreateModel } from './schemaOptions';

export interface RecurringTransactionDoc {
  id: string;
  family_id: string;
  created_by: string;
  category_id: string;
  amount: number;
  type: 'income' | 'expense';
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  next_date: string;
  description: string;
  active: boolean;
  account_id: string;
  created_at: string;
}

const RecurringTransactionSchema = new Schema<RecurringTransactionDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    family_id: { type: String, required: true, index: true },
    created_by: { type: String, required: true },
    category_id: { type: String, required: true },
    amount: { type: Number, required: true },
    type: { type: String, enum: ['income', 'expense'], required: true },
    frequency: { type: String, enum: ['daily', 'weekly', 'monthly', 'yearly'], required: true },
    next_date: { type: String, required: true },
    description: { type: String, required: true },
    active: { type: Boolean, default: true },
    account_id: { type: String, required: true },
    created_at: { type: String, required: true },
  },
  createFinSyncSchemaOptions('recurring_transactions')
);

export const RecurringTransactionModel = getOrCreateModel<RecurringTransactionDoc>(
  'RecurringTransaction',
  RecurringTransactionSchema
);
