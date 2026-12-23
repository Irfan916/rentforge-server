import { Schema, model } from 'mongoose';

const reviewSchema = new Schema(
  {
    customerName: { type: String, required: true, trim: true },
    customerImage: { type: String, default: '' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

export const Review = model('Review', reviewSchema);
