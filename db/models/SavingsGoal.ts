import { Schema } from 'mongoose';
import { createFinSyncSchemaOptions, getOrCreateModel } from './schemaOptions';

export interface SavingsGoalDoc {
  id: string;
  family_id: string;
  name: string;
  description: string;
  target_amount: number;
  current_amount: number;
  target_date: string;
  created_by: string;
  status: 'in_progress' | 'completed' | 'paused';
  icon?: string;
  created_at: string;
  updated_at: string;
}

const SavingsGoalSchema = new Schema<SavingsGoalDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    family_id: { type: String, required: true, index: true },
    name: { type: String, required: true },
    description: { type: String, default: '' },
    target_amount: { type: Number, required: true },
    current_amount: { type: Number, default: 0 },
    target_date: { type: String, required: true },
    created_by: { type: String, required: true },
    status: { type: String, enum: ['in_progress', 'completed', 'paused'], default: 'in_progress' },
    icon: { type: String, default: 'Target' },
    created_at: { type: String, required: true },
    updated_at: { type: String, required: true },
  },
  createFinSyncSchemaOptions('savings_goals')
);

export const SavingsGoalModel = getOrCreateModel<SavingsGoalDoc>('SavingsGoal', SavingsGoalSchema);
