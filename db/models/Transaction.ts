import { Schema } from 'mongoose';
import { createFinSyncSchemaOptions, getOrCreateModel } from './schemaOptions';

export interface TransactionDoc {
  id: string;
  family_id: string;
  user_id: string;
  account_id: string;
  category_id: string;
  custom_category?: string | null;
  type: 'income' | 'expense' | 'transfer' | 'refund' | 'adjustment';
  amount: number;
  description: string;
  transaction_date: string;
  payment_method: string;
  notes?: string;
  is_shared: boolean;
  visibility?: string;
  internal_transfer_type?: string;
  idempotency_key?: string;
  status: 'cleared' | 'pending' | 'reconciled' | 'voided';
  receipt_url?: string;
  from_account_id?: string;
  to_account_id?: string;
  created_at: string;
  updated_at: string;
}

const TransactionSchema = new Schema<TransactionDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    family_id: { type: String, required: true, index: true },
    user_id: { type: String, required: true, index: true },
    account_id: { type: String, required: true, index: true },
    category_id: { type: String, required: true },
    custom_category: { type: String, default: null },
    type: { type: String, enum: ['income', 'expense', 'transfer', 'refund', 'adjustment'], required: true },
    amount: { type: Number, required: true },
    description: { type: String, required: true },
    transaction_date: { type: String, required: true, index: true },
    payment_method: { type: String, default: 'UPI' },
    notes: { type: String },
    is_shared: { type: Boolean, default: true },
    visibility: { type: String },
    internal_transfer_type: { type: String },
    idempotency_key: { type: String },
    status: { type: String, enum: ['cleared', 'pending', 'reconciled', 'voided'], default: 'cleared' },
    receipt_url: { type: String },
    from_account_id: { type: String },
    to_account_id: { type: String },
    created_at: { type: String, required: true },
    updated_at: { type: String, required: true },
  },
  createFinSyncSchemaOptions('transactions')
);

TransactionSchema.index({ family_id: 1, transaction_date: -1 });

export const TransactionModel = getOrCreateModel<TransactionDoc>('Transaction', TransactionSchema);
