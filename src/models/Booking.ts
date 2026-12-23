import { Schema, model } from 'mongoose';
import { RENTAL_TYPES } from './Equipment';

const bookingSchema = new Schema(
  {
    equipmentId: { type: Schema.Types.ObjectId, ref: 'Equipment', required: true },
    equipmentName: { type: String, required: true },
    equipmentImage: { type: String, default: '' },
    category: { type: String, default: '' },
    customerEmail: { type: String, required: true, trim: true, lowercase: true },
    customerName: { type: String, default: '' },
    ownerEmail: { type: String, required: true, trim: true, lowercase: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    quantity: { type: Number, required: true, min: 1 },
    contactNumber: { type: String, required: true, trim: true },
    deliveryAddress: { type: String, required: true, trim: true },
    notes: { type: String, trim: true, default: '' },
    totalAmount: { type: Number, required: true, min: 0 },
    rentalPrice: { type: Number, required: true, min: 0 },
    rentalType: { type: String, enum: [...RENTAL_TYPES], required: true },
    paymentStatus: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid' },
    bookingStatus: {
      type: String,
      enum: ['pending', 'confirmed', 'completed', 'cancelled'],
      default: 'pending',
    },
    stripeSessionId: { type: String, default: '' },
  },
  { timestamps: true }
);

bookingSchema.index({ customerEmail: 1, createdAt: -1 });
bookingSchema.index({ ownerEmail: 1, createdAt: -1 });
bookingSchema.index({ equipmentId: 1, startDate: 1, endDate: 1 });
bookingSchema.index({ stripeSessionId: 1 });

export const Booking = model('Booking', bookingSchema);
