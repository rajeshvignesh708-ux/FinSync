import { Schema } from 'mongoose';
import { createFinSyncSchemaOptions, getOrCreateModel } from './schemaOptions';

export interface AuditLogDoc {
  id: string;
  family_id: string;
  user_id: string;
  user_name: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

const AuditLogSchema = new Schema<AuditLogDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    family_id: { type: String, required: true, index: true },
    user_id: { type: String, required: true },
    user_name: { type: String, required: true },
    action: { type: String, required: true },
    entity_type: { type: String, required: true },
    entity_id: { type: String },
    metadata: { type: Schema.Types.Mixed, default: {} },
    created_at: { type: String, required: true, index: true },
  },
  createFinSyncSchemaOptions('audit_logs')
);

export const AuditLogModel = getOrCreateModel<AuditLogDoc>('AuditLog', AuditLogSchema);
