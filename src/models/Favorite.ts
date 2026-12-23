import { Schema, model } from 'mongoose';

const favoriteSchema = new Schema(
  {
    customerEmail: { type: String, required: true, trim: true, lowercase: true },
    equipmentId: { type: Schema.Types.ObjectId, ref: 'Equipment', required: true },
  },
  { timestamps: true }
);

favoriteSchema.index({ customerEmail: 1, equipmentId: 1 }, { unique: true });

export const Favorite = model('Favorite', favoriteSchema);
