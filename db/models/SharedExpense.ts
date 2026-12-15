import { Schema } from 'mongoose';
import { createFinSyncSchemaOptions, getOrCreateModel } from './schemaOptions';

export interface SharedExpenseDoc {
  id: string;
  family_id: string;
  title: string;
  total_amount: number;
  paid_by_member_id: string;
  paid_by_member_name: string;
  category_id: string;
  date: string;
  split_type: 'equal' | 'custom';
  shares: Array<{
    member_id: string;
    member_name: string;
    amount: number;
    settled: boolean;
    settled_at?: string;
  }>;
  created_at: string;
}

const SplitShareSubSchema = new Schema(
  {
    member_id: { type: String, required: true },
    member_name: { type: String, required: true },
    amount: { type: Number, required: true },
    settled: { type: Boolean, default: false },
    settled_at: { type: String },
  },
  { _id: false }
);

const SharedExpenseSchema = new Schema<SharedExpenseDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    family_id: { type: String, required: true, index: true },
    title: { type: String, required: true },
    total_amount: { type: Number, required: true },
    paid_by_member_id: { type: String, required: true },
    paid_by_member_name: { type: String, required: true },
    category_id: { type: String, required: true },
    date: { type: String, required: true },
    split_type: { type: String, enum: ['equal', 'custom'], default: 'equal' },
    shares: { type: [SplitShareSubSchema], default: [] },
    created_at: { type: String, required: true },
  },
  createFinSyncSchemaOptions('shared_expenses')
);

export const SharedExpenseModel = getOrCreateModel<SharedExpenseDoc>('SharedExpense', SharedExpenseSchema);
