import { Schema } from 'mongoose';
import { createFinSyncSchemaOptions, getOrCreateModel } from './schemaOptions';

export interface InvestmentDoc {
  id: string;
  family_id: string;
  name: string;
  type: string;
  institution: string;
  invested_amount: number;
  current_value: number;
  units?: number;
  purchase_date: string;
  notes?: string;
}

const InvestmentSchema = new Schema<InvestmentDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    family_id: { type: String, required: true, index: true },
    name: { type: String, required: true },
    type: { type: String, required: true },
    institution: { type: String, default: '' },
    invested_amount: { type: Number, required: true },
    current_value: { type: Number, required: true },
    units: { type: Number },
    purchase_date: { type: String, required: true },
    notes: { type: String },
  },
  createFinSyncSchemaOptions('investments')
);

export const InvestmentModel = getOrCreateModel<InvestmentDoc>('Investment', InvestmentSchema);
