import { Schema } from 'mongoose';
import { createFinSyncSchemaOptions, getOrCreateModel } from './schemaOptions';

export interface NotificationDoc {
  id: string;
  user_id: string;
  family_id: string;
  type: string;
  title: string;
  message: string;
  read_at?: string | null;
  created_at: string;
}

const NotificationSchema = new Schema<NotificationDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    user_id: { type: String, required: true, index: true },
    family_id: { type: String, required: true, index: true },
    type: { type: String, required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    read_at: { type: String, default: null },
    created_at: { type: String, required: true },
  },
  createFinSyncSchemaOptions('notifications')
);

export const NotificationModel = getOrCreateModel<NotificationDoc>('Notification', NotificationSchema);
