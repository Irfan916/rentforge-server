import { Schema, model } from 'mongoose';

export const ROLES = ['customer', 'owner', 'admin'] as const;
export type Role = (typeof ROLES)[number];

// The `user` collection is owned by BetterAuth on the client. This model only
// reads it (and updates profile fields / role) — never auth fields.
// strict:false so BetterAuth fields (emailVerified, etc.) are preserved.
const userSchema = new Schema(
  {
    name: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    image: { type: String },
    role: { type: String, enum: [...ROLES], default: 'customer' },
    phone: { type: String, trim: true, default: '' },
    address: { type: String, trim: true, default: '' },
    createdAt: { type: Date },
  },
  { collection: 'user', strict: false }
);

export const User = model('User', userSchema);

// Shape returned to the client (contract: { _id/id, name, email, image, role, phone, address, createdAt })
export const toPublicUser = (doc: any) => ({
  _id: doc?._id ? String(doc._id) : undefined,
  id: doc?._id ? String(doc._id) : undefined,
  name: doc?.name ?? '',
  email: doc?.email ?? '',
  image: doc?.image ?? null,
  role: ROLES.includes(doc?.role) ? doc.role : 'customer',
  phone: doc?.phone ?? '',
  address: doc?.address ?? '',
  createdAt: doc?.createdAt ?? null,
});
