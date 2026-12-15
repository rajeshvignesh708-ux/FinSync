import { Schema } from 'mongoose';
import { createFinSyncSchemaOptions, getOrCreateModel } from './schemaOptions';

export interface FamilyInvitationDoc {
  id: string;
  family_id: string;
  invite_code: string;
  invite_link: string;
  invited_role: string;
  email?: string;
  status: 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REVOKED' | 'DECLINED';
  created_by: string;
  created_at: string;
  expires_at: string;
}

const FamilyInvitationSchema = new Schema<FamilyInvitationDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    family_id: { type: String, required: true, index: true },
    invite_code: { type: String, required: true, index: true },
    invite_link: { type: String, required: true },
    invited_role: { type: String, required: true },
    email: { type: String },
    status: { type: String, enum: ['PENDING', 'ACCEPTED', 'EXPIRED', 'REVOKED', 'DECLINED'], default: 'PENDING' },
    created_by: { type: String, required: true },
    created_at: { type: String, required: true },
    expires_at: { type: String, required: true },
  },
  createFinSyncSchemaOptions('invitations')
);

export const FamilyInvitationModel = getOrCreateModel<FamilyInvitationDoc>(
  'FamilyInvitation',
  FamilyInvitationSchema
);
