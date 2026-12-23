import { Schema, model } from 'mongoose';

const paymentSchema = new Schema(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
    customerEmail: { type: String, required: true, trim: true, lowercase: true },
    ownerEmail: { type: String, required: true, trim: true, lowercase: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'bdt' },
    transactionId: { type: String, default: '' },
    status: { type: String, default: 'paid' },
    paidAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// One payment per booking — guards the idempotent verify endpoint.
paymentSchema.index({ bookingId: 1 }, { unique: true });
paymentSchema.index({ ownerEmail: 1, paidAt: -1 });

export const Payment = model('Payment', paymentSchema);
