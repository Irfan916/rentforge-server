import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { Equipment } from '../models/Equipment';
import { Booking } from '../models/Booking';
import { Review } from '../models/Review';
import { User } from '../models/User';
import { serverError } from '../utils/helpers';

const router = Router();

const hostOf = (value?: string) => {
  if (!value) return null;
  try {
    return new URL(value.trim()).host;
  } catch {
    return null;
  }
};

// GET /api/health
router.get('/health', (req: Request, res: Response) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.status(dbConnected ? 200 : 503).json({
    status: dbConnected ? 'ok' : 'degraded',
    db: dbConnected ? 'connected' : 'disconnected',
    auth: {
      issuerHost: hostOf(process.env.AUTH_ISSUER),
      jwksHost: hostOf(process.env.JWKS_URL),
    },
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
    timestamp: new Date().toISOString(),
  });
});

// GET /api/reviews?limit=6
router.get('/reviews', async (req: Request, res: Response) => {
  try {
    const rawLimit = Number(req.query.limit);
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 50) : 6;
    const reviews = await Review.find().sort({ createdAt: -1 }).limit(limit);
    res.json(reviews);
  } catch (error) {
    serverError(res, error, 'Get reviews failed:');
  }
});

// GET /api/stats — home page counters
router.get('/stats', async (req: Request, res: Response) => {
  try {
    const [totalEquipment, totalOwners, totalCustomers, totalRentals] = await Promise.all([
      Equipment.countDocuments({ status: 'approved' }),
      Equipment.distinct('ownerEmail', { status: 'approved' }).then((emails) => emails.length),
      User.countDocuments({ role: 'customer' }),
      Booking.countDocuments({
        paymentStatus: 'paid',
        bookingStatus: { $in: ['confirmed', 'completed'] },
      }),
    ]);
    res.json({ totalEquipment, totalOwners, totalCustomers, totalRentals });
  } catch (error) {
    serverError(res, error, 'Get stats failed:');
  }
});

export default router;
