import { Router, Response } from 'express';
import mongoose from 'mongoose';
import { verifyToken, verifyAdmin, AuthRequest } from '../middleware/auth';
import { Equipment, EQUIPMENT_STATUSES } from '../models/Equipment';
import { Booking } from '../models/Booking';
import { Payment } from '../models/Payment';
import { User, ROLES, toPublicUser } from '../models/User';
import { isValidId, lastMonths, monthKey, serverError } from '../utils/helpers';

const router = Router();
router.use('/admin', verifyToken, verifyAdmin);

// BetterAuth user ids are ObjectIds, but tolerate plain string ids too
const userIdFilter = (id: string) =>
  mongoose.Types.ObjectId.isValid(id) ? { _id: new mongoose.Types.ObjectId(id) } : { _id: id as any };

// GET /api/admin/users
router.get('/admin/users', async (req: AuthRequest, res: Response) => {
  try {
    const users: any[] = await User.find().sort({ createdAt: -1 }).lean();
    res.json(users.map(toPublicUser));
  } catch (error) {
    serverError(res, error, 'Get admin users failed:');
  }
});

// PATCH /api/admin/users/:id/role { role }
router.patch('/admin/users/:id/role', async (req: AuthRequest, res: Response) => {
  try {
    const { role } = req.body ?? {};
    if (typeof role !== 'string' || !(ROLES as readonly string[]).includes(role)) {
      return res.status(400).json({ message: 'Role must be customer, owner or admin.' });
    }
    const target: any = await User.findOne(userIdFilter(req.params.id)).lean();
    if (!target) return res.status(404).json({ message: 'User not found' });

    if (target.email === req.user!.email && role !== 'admin') {
      return res.status(400).json({ message: 'You cannot remove your own admin role.' });
    }

    const user: any = await User.findOneAndUpdate(
      userIdFilter(req.params.id),
      { $set: { role } },
      { new: true }
    ).lean();
    res.json({ message: 'User role updated successfully', user: toPublicUser(user) });
  } catch (error) {
    serverError(res, error, 'Update user role failed:');
  }
});

// GET /api/admin/equipment?status=
router.get('/admin/equipment', async (req: AuthRequest, res: Response) => {
  try {
    const filter: Record<string, any> = {};
    const { status } = req.query;
    if (typeof status === 'string' && status) {
      if (!(EQUIPMENT_STATUSES as readonly string[]).includes(status)) {
        return res.status(400).json({ message: 'Status must be pending, approved or rejected.' });
      }
      filter.status = status;
    }
    const items = await Equipment.find(filter).sort({ createdAt: -1 });
    res.json(items);
  } catch (error) {
    serverError(res, error, 'Get admin equipment failed:');
  }
});

// PATCH /api/admin/equipment/:id/status { status }
router.patch('/admin/equipment/:id/status', async (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.body ?? {};
    if (typeof status !== 'string' || !(EQUIPMENT_STATUSES as readonly string[]).includes(status)) {
      return res.status(400).json({ message: 'Status must be pending, approved or rejected.' });
    }
    if (!isValidId(req.params.id)) {
      return res.status(404).json({ message: 'Equipment not found' });
    }
    const equipment = await Equipment.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true }
    );
    if (!equipment) return res.status(404).json({ message: 'Equipment not found' });
    res.json({ message: `Equipment ${status} successfully`, equipment });
  } catch (error) {
    serverError(res, error, 'Update equipment status failed:');
  }
});

// DELETE /api/admin/equipment/:id (admin alias of DELETE /api/equipment/:id)
router.delete('/admin/equipment/:id', async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(404).json({ message: 'Equipment not found' });
    }
    const deleted = await Equipment.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Equipment not found' });
    res.json({ message: 'Equipment deleted successfully' });
  } catch (error) {
    serverError(res, error, 'Delete equipment (admin) failed:');
  }
});

// GET /api/admin/rentals
router.get('/admin/rentals', async (req: AuthRequest, res: Response) => {
  try {
    const rentals = await Booking.find().sort({ createdAt: -1 });
    res.json(rentals);
  } catch (error) {
    serverError(res, error, 'Get admin rentals failed:');
  }
});

// GET /api/admin/analytics
router.get('/admin/analytics', async (req: AuthRequest, res: Response) => {
  try {
    const [totalUsers, totalEquipment, totalBookings, pendingApprovals, completedRentals, payments, bookings] =
      await Promise.all([
        User.countDocuments(),
        Equipment.countDocuments(),
        Booking.countDocuments(),
        Equipment.countDocuments({ status: 'pending' }),
        Booking.countDocuments({ bookingStatus: 'completed' }),
        Payment.find().select('amount paidAt').lean(),
        Booking.find().select('createdAt').lean(),
      ]);

    const totalRevenue = payments.reduce((sum, p) => sum + (p.amount || 0), 0);

    const months = lastMonths(6);
    const buckets = new Map(months.map((m) => [m.key, { month: m.label, bookings: 0, revenue: 0 }]));
    for (const booking of bookings) {
      const bucket = buckets.get(monthKey(new Date((booking as any).createdAt)));
      if (bucket) bucket.bookings += 1;
    }
    for (const payment of payments) {
      const bucket = buckets.get(monthKey(new Date(payment.paidAt)));
      if (bucket) bucket.revenue += payment.amount || 0;
    }

    res.json({
      totalUsers,
      totalEquipment,
      totalBookings,
      pendingApprovals,
      completedRentals,
      totalRevenue,
      monthlyBookings: months.map((m) => buckets.get(m.key)),
    });
  } catch (error) {
    serverError(res, error, 'Get admin analytics failed:');
  }
});

export default router;
