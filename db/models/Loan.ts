import { Schema } from 'mongoose';
import { createFinSyncSchemaOptions, getOrCreateModel } from './schemaOptions';

export interface LoanDoc {
  id: string;
  family_id: string;
  name: string;
  type: string;
  lender_or_borrower: string;
  principal_amount: number;
  interest_rate: number;
  monthly_emi: number;
  due_day_of_month: number;
  remaining_balance: number;
  total_paid: number;
  completion_date: string;
  status: 'active' | 'closed';
  created_at: string;
}

const LoanSchema = new Schema<LoanDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    family_id: { type: String, required: true, index: true },
    name: { type: String, required: true },
    type: { type: String, required: true },
    lender_or_borrower: { type: String, required: true },
    principal_amount: { type: Number, required: true },
    interest_rate: { type: Number, default: 0 },
    monthly_emi: { type: Number, default: 0 },
    due_day_of_month: { type: Number, default: 1 },
    remaining_balance: { type: Number, required: true },
    total_paid: { type: Number, default: 0 },
    completion_date: { type: String, required: true },
    status: { type: String, enum: ['active', 'closed'], default: 'active' },
    created_at: { type: String, required: true },
  },
  createFinSyncSchemaOptions('loans')
);

export const LoanModel = getOrCreateModel<LoanDoc>('Loan', LoanSchema);
