import { Schema } from 'mongoose';
import { createFinSyncSchemaOptions, getOrCreateModel } from './schemaOptions';

export interface BudgetDoc {
  id: string;
  family_id: string;
  name: string;
  period: 'monthly' | 'weekly';
  start_date: string;
  end_date: string;
  total_amount: number;
  created_by: string;
  categories: Array<{
    id: string;
    budget_id: string;
    category_id: string;
    allocated_amount: number;
  }>;
  alert_thresholds?: number[];
  created_at: string;
  updated_at: string;
}

const BudgetCategorySubSchema = new Schema(
  {
    id: { type: String, required: true },
    budget_id: { type: String, required: true },
    category_id: { type: String, required: true },
    allocated_amount: { type: Number, required: true, default: 0 },
  },
  { _id: false }
);

const BudgetSchema = new Schema<BudgetDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    family_id: { type: String, required: true, index: true },
    name: { type: String, required: true },
    period: { type: String, enum: ['monthly', 'weekly'], default: 'monthly' },
    start_date: { type: String, required: true },
    end_date: { type: String, required: true },
    total_amount: { type: Number, required: true, default: 0 },
    created_by: { type: String, required: true },
    categories: { type: [BudgetCategorySubSchema], default: [] },
    alert_thresholds: { type: [Number], default: [70, 80, 90, 100] },
    created_at: { type: String, required: true },
    updated_at: { type: String, required: true },
  },
  createFinSyncSchemaOptions('budgets')
);

export const BudgetModel = getOrCreateModel<BudgetDoc>('Budget', BudgetSchema);
