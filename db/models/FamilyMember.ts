import { Schema } from 'mongoose';
import { createFinSyncSchemaOptions, getOrCreateModel } from './schemaOptions';

export interface FamilyMemberDoc {
  id: string;
  family_id: string;
  user_id: string;
  user: {
    id: string;
    name: string;
    email: string;
    avatar_url?: string;
    phone?: string;
    date_of_birth?: string;
    gender?: string;
    location?: string;
    bio?: string;
    created_at: string;
    updated_at: string;
  };
  role: string;
  status: 'active' | 'pending' | 'suspended';
  joined_at: string;
  created_at: string;
  income_sharing_enabled?: boolean;
  expense_sharing_enabled?: boolean;
  custom_permissions?: Record<string, boolean>;
  monthly_allowance?: number;
  monthly_spending_limit?: number;
}

const FamilyMemberSchema = new Schema<FamilyMemberDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    family_id: { type: String, required: true, index: true },
    user_id: { type: String, required: true, index: true },
    user: { type: Schema.Types.Mixed, required: true },
    role: { type: String, required: true },
    status: { type: String, enum: ['active', 'pending', 'suspended'], default: 'active' },
    joined_at: { type: String, required: true },
    created_at: { type: String, required: true },
    income_sharing_enabled: { type: Boolean, default: true },
    expense_sharing_enabled: { type: Boolean, default: true },
    custom_permissions: { type: Schema.Types.Mixed, default: {} },
    monthly_allowance: { type: Number, default: 0 },
    monthly_spending_limit: { type: Number, default: 0 },
  },
  createFinSyncSchemaOptions('family_members')
);

FamilyMemberSchema.index({ family_id: 1, user_id: 1 });

export const FamilyMemberModel = getOrCreateModel<FamilyMemberDoc>('FamilyMember', FamilyMemberSchema);
