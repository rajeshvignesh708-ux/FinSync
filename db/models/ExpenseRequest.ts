import { Schema } from 'mongoose';
import { createFinSyncSchemaOptions, getOrCreateModel } from './schemaOptions';

export interface ExpenseRequestDoc {
  id: string;
  family_id: string;
  requested_by: string;
  requester_name: string;
  amount: number;
  category_id: string;
  title: string;
  description: string;
  request_type?: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  reviewed_by?: string;
  reviewer_name?: string;
  reviewed_at?: string;
  review_comment?: string;
  created_at: string;
}

const ExpenseRequestSchema = new Schema<ExpenseRequestDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    family_id: { type: String, required: true, index: true },
    requested_by: { type: String, required: true },
    requester_name: { type: String, required: true },
    amount: { type: Number, required: true },
    category_id: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    request_type: { type: String },
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'cancelled'], default: 'pending' },
    reviewed_by: { type: String },
    reviewer_name: { type: String },
    reviewed_at: { type: String },
    review_comment: { type: String },
    created_at: { type: String, required: true },
  },
  createFinSyncSchemaOptions('expense_requests')
);

export const ExpenseRequestModel = getOrCreateModel<ExpenseRequestDoc>('ExpenseRequest', ExpenseRequestSchema);
