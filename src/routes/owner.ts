import { Router, Response } from 'express';
import { verifyToken, verifyOwner, AuthRequest } from '../middleware/auth';
import { Equipment } from '../models/Equipment';
import { Booking } from '../models/Booking';
import { Payment } from '../models/Payment';
import { lastMonths, monthKey, serverError } from '../utils/helpers';

const router = Router();
router.use('/owner', verifyToken, verifyOwner);

// GET /api/owner/rentals — bookings for this owner's equipment
router.get('/owner/rentals', async (req: AuthRequest, res: Response) => {
  try {
    const rentals = await Booking.find({ ownerEmail: req.user!.email }).sort({ createdAt: -1 });
    res.json(rentals);
  } catch (error) {
    serverError(res, error, 'Get owner rentals failed:');
  }
});

// GET /api/owner/analytics
router.get('/owner/analytics', async (req: AuthRequest, res: Response) => {
  try {
    const ownerEmail = req.user!.email;
    const [totalEquipment, pendingEquipment, totalRentals, completedRentals, payments] =
      await Promise.all([
        Equipment.countDocuments({ ownerEmail }),
        Equipment.countDocuments({ ownerEmail, status: 'pending' }),
        Booking.countDocuments({ ownerEmail }),
        Booking.countDocuments({ ownerEmail, bookingStatus: 'completed' }),
        Payment.find({ ownerEmail }).select('amount paidAt').lean(),
      ]);

    const totalEarnings = payments.reduce((sum, p) => sum + (p.amount || 0), 0);

    const months = lastMonths(6);
    const buckets = new Map(months.map((m) => [m.key, { month: m.label, earnings: 0, bookings: 0 }]));
    for (const payment of payments) {
      const bucket = buckets.get(monthKey(new Date(payment.paidAt)));
      if (bucket) {
        bucket.earnings += payment.amount || 0;
        bucket.bookings += 1;
      }
    }

    res.json({
      totalEquipment,
      pendingEquipment,
      totalRentals,
      completedRentals,
      totalEarnings,
      monthlyEarnings: months.map((m) => buckets.get(m.key)),
    });
  } catch (error) {
    serverError(res, error, 'Get owner analytics failed:');
  }
});

export default router;
