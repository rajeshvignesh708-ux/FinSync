import { Schema } from 'mongoose';
import { createFinSyncSchemaOptions, getOrCreateModel } from './schemaOptions';

export interface CategoryDoc {
  id: string;
  family_id: string;
  name: string;
  type: 'income' | 'expense';
  icon: string;
  color: string;
  is_default: boolean;
}

const CategorySchema = new Schema<CategoryDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    family_id: { type: String, required: true, index: true },
    name: { type: String, required: true },
    type: { type: String, enum: ['income', 'expense'], required: true },
    icon: { type: String, default: 'Tag' },
    color: { type: String, default: '#22A05B' },
    is_default: { type: Boolean, default: false },
  },
  createFinSyncSchemaOptions('categories')
);

export const CategoryModel = getOrCreateModel<CategoryDoc>('Category', CategorySchema);
