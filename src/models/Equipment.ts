import { Schema, model } from 'mongoose';

export const CATEGORIES = [
  'Construction Equipment',
  'Photography Equipment',
  'Vehicles & Transportation',
  'Agriculture Equipment',
  'Electronics',
  'Event Equipment',
] as const;

export const RENTAL_TYPES = ['daily', 'weekly', 'monthly'] as const;
export const EQUIPMENT_STATUSES = ['pending', 'approved', 'rejected'] as const;

const equipmentSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: { type: String, required: true, enum: [...CATEGORIES] },
    location: { type: String, required: true, trim: true },
    rentalPrice: { type: Number, required: true, min: 0 },
    rentalType: { type: String, required: true, enum: [...RENTAL_TYPES] },
    availableQuantity: { type: Number, required: true, min: 0, default: 1 },
    condition: { type: String, trim: true, default: '' },
    brand: { type: String, trim: true, default: '' },
    model: { type: String, trim: true, default: '' },
    image: { type: String, required: true, trim: true },
    terms: { type: String, trim: true, default: '' },
    status: { type: String, enum: [...EQUIPMENT_STATUSES], default: 'pending' },
    ownerEmail: { type: String, required: true, trim: true, lowercase: true },
    ownerName: { type: String, default: '' },
    ownerImage: { type: String, default: '' },
  },
  { timestamps: true }
);

equipmentSchema.index({ status: 1, createdAt: -1 });
equipmentSchema.index({ ownerEmail: 1, createdAt: -1 });
equipmentSchema.index({ category: 1, status: 1 });

export const Equipment = model('Equipment', equipmentSchema);
