import { Router, Response } from 'express';
import { verifyToken, verifyRenter, AuthRequest } from '../middleware/auth';
import { Equipment } from '../models/Equipment';
import { Favorite } from '../models/Favorite';
import { Booking } from '../models/Booking';
import { isValidId, serverError } from '../utils/helpers';

const router = Router();

// All customer routes: logged in + role customer
// Scope auth to this router's own paths only — an unscoped use() would
// also run for later routers (owner/admin) mounted under /api.
router.use(['/favorites', '/bookings', '/my-rentals'], verifyToken, verifyRenter);

// ---------- Favorites ----------

// GET /api/favorites -> [{ _id, equipmentId, equipment, createdAt }]
router.get('/favorites', async (req: AuthRequest, res: Response) => {
  try {
    const favorites = await Favorite.find({ customerEmail: req.user!.email })
      .sort({ createdAt: -1 })
      .populate('equipmentId')
      .lean();
    res.json(
      favorites.map((fav: any) => ({
        _id: fav._id,
        equipmentId: fav.equipmentId?._id ?? fav.equipmentId,
        equipment: fav.equipmentId?._id ? fav.equipmentId : null,
        createdAt: fav.createdAt,
      }))
    );
  } catch (error) {
    serverError(res, error, 'Get favorites failed:');
  }
});

// GET /api/favorites/check/:equipmentId
router.get('/favorites/check/:equipmentId', async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidId(req.params.equipmentId)) return res.json({ isFavorite: false });
    const existing = await Favorite.findOne({
      customerEmail: req.user!.email,
      equipmentId: req.params.equipmentId,
    });
    res.json({ isFavorite: Boolean(existing) });
  } catch (error) {
    serverError(res, error, 'Check favorite failed:');
  }
});

// POST /api/favorites { equipmentId }
router.post('/favorites', async (req: AuthRequest, res: Response) => {
  try {
    const { equipmentId } = req.body ?? {};
    if (!isValidId(equipmentId)) {
      return res.status(400).json({ message: 'A valid equipmentId is required.' });
    }
    const equipment = await Equipment.findById(equipmentId);
    if (!equipment || equipment.status !== 'approved') {
      return res.status(404).json({ message: 'Equipment not found' });
    }
    const existing = await Favorite.findOne({
      customerEmail: req.user!.email,
      equipmentId,
    });
    if (existing) {
      return res.status(400).json({ message: 'Already in favorites' });
    }
    try {
      await Favorite.create({ customerEmail: req.user!.email, equipmentId });
    } catch (error: any) {
      if (error?.code === 11000) {
        return res.status(400).json({ message: 'Already in favorites' });
      }
      throw error;
    }
    res.status(201).json({ message: 'Added to favorites' });
  } catch (error) {
    serverError(res, error, 'Add favorite failed:');
  }
});

// DELETE /api/favorites/:equipmentId
router.delete('/favorites/:equipmentId', async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidId(req.params.equipmentId)) {
      return res.status(404).json({ message: 'Favorite not found' });
    }
    const deleted = await Favorite.findOneAndDelete({
      customerEmail: req.user!.email,
      equipmentId: req.params.equipmentId,
    });
    if (!deleted) return res.status(404).json({ message: 'Favorite not found' });
    res.json({ message: 'Removed from favorites' });
  } catch (error) {
    serverError(res, error, 'Remove favorite failed:');
  }
});

// ---------- Bookings ----------

// POST /api/bookings — server calculates the price and checks availability
router.post('/bookings', async (req: AuthRequest, res: Response) => {
  try {
    const { equipmentId, startDate, endDate, quantity, contactNumber, deliveryAddress, notes } =
      req.body ?? {};

    if (!isValidId(equipmentId)) {
      return res.status(400).json({ message: 'A valid equipmentId is required.' });
    }
    const equipment = await Equipment.findById(equipmentId);
    if (!equipment || equipment.status !== 'approved') {
      return res.status(404).json({ message: 'Equipment not found' });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({ message: 'Please provide valid start and end dates.' });
    }
    if (end <= start) {
      return res.status(400).json({ message: 'End date must be after the start date.' });
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (start < today) {
      return res.status(400).json({ message: 'Start date cannot be in the past.' });
    }

    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({ message: 'Quantity must be a whole number of at least 1.' });
    }
    const contact = typeof contactNumber === 'string' ? contactNumber.trim() : '';
    if (!contact) return res.status(400).json({ message: 'Contact number is required.' });
    const address = typeof deliveryAddress === 'string' ? deliveryAddress.trim() : '';
    if (!address) return res.status(400).json({ message: 'Delivery address is required.' });

    // Availability: units already taken by paid, confirmed/completed bookings
    // that overlap the requested range.
    const overlapping = await Booking.find({
      equipmentId: equipment._id,
      paymentStatus: 'paid',
      bookingStatus: { $in: ['confirmed', 'completed'] },
      startDate: { $lt: end },
      endDate: { $gt: start },
    }).select('quantity');
    const bookedQuantity = overlapping.reduce((sum, b) => sum + b.quantity, 0);
    const remaining = equipment.availableQuantity - bookedQuantity;
    if (qty > remaining) {
      return res.status(409).json({
        message:
          remaining > 0
            ? `Only ${remaining} unit(s) available for the selected dates.`
            : 'This equipment is fully booked for the selected dates.',
      });
    }

    // Price: days -> daily/weekly/monthly units
    const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86400000));
    const units =
      equipment.rentalType === 'weekly' ? Math.ceil(days / 7)
      : equipment.rentalType === 'monthly' ? Math.ceil(days / 30)
      : days;
    const totalAmount = equipment.rentalPrice * units * qty;

    const booking = await Booking.create({
      equipmentId: equipment._id,
      equipmentName: equipment.name,
      equipmentImage: equipment.image,
      category: equipment.category,
      customerEmail: req.user!.email,
      customerName: req.user!.name ?? '',
      ownerEmail: equipment.ownerEmail,
      startDate: start,
      endDate: end,
      quantity: qty,
      contactNumber: contact,
      deliveryAddress: address,
      notes: typeof notes === 'string' ? notes.trim() : '',
      totalAmount,
      rentalPrice: equipment.rentalPrice,
      rentalType: equipment.rentalType,
      paymentStatus: 'unpaid',
      bookingStatus: 'pending',
    });

    res.status(201).json({ message: 'Booking created successfully', booking });
  } catch (error) {
    serverError(res, error, 'Create booking failed:');
  }
});

// GET /api/my-rentals
router.get('/my-rentals', async (req: AuthRequest, res: Response) => {
  try {
    const rentals = await Booking.find({ customerEmail: req.user!.email }).sort({ createdAt: -1 });
    res.json(rentals);
  } catch (error) {
    serverError(res, error, 'Get my rentals failed:');
  }
});

export default router;
