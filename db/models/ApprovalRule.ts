import { Schema } from 'mongoose';
import { createFinSyncSchemaOptions, getOrCreateModel } from './schemaOptions';

export interface ApprovalRuleDoc {
  id: string;
  family_id: string;
  name: string;
  min_amount: number;
  max_amount: number;
  required_role: string;
  auto_approved: boolean;
  applies_to_children_only: boolean;
}

const ApprovalRuleSchema = new Schema<ApprovalRuleDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    family_id: { type: String, required: true, index: true },
    name: { type: String, required: true },
    min_amount: { type: Number, required: true },
    max_amount: { type: Number, required: true },
    required_role: { type: String, required: true },
    auto_approved: { type: Boolean, default: false },
    applies_to_children_only: { type: Boolean, default: false },
  },
  createFinSyncSchemaOptions('approval_rules')
);

export const ApprovalRuleModel = getOrCreateModel<ApprovalRuleDoc>('ApprovalRule', ApprovalRuleSchema);
