import { Router, Response } from 'express';
import Stripe from 'stripe';
import { verifyToken, verifyRenter, AuthRequest } from '../middleware/auth';
import { Booking } from '../models/Booking';
import { Payment } from '../models/Payment';
import { isValidId, serverError } from '../utils/helpers';

const router = Router();
router.use('/payments', verifyToken, verifyRenter);

const NOT_CONFIGURED =
  'Online payment is not configured yet. Please contact the RentForge team to complete your booking.';

const getStripe = (): Stripe | null => {
  const key = process.env.STRIPE_SECRET_KEY;
  return key ? new Stripe(key) : null;
};

const clientUrl = () =>
  (process.env.CLIENT_URL || 'http://localhost:3000').split(',')[0].trim().replace(/\/$/, '');

// POST /api/payments/create-checkout-session { bookingId } -> { url }
router.post('/payments/create-checkout-session', async (req: AuthRequest, res: Response) => {
  try {
    const stripe = getStripe();
    if (!stripe) return res.status(503).json({ message: NOT_CONFIGURED });

    const { bookingId } = req.body ?? {};
    if (!isValidId(bookingId)) {
      return res.status(400).json({ message: 'A valid bookingId is required.' });
    }
    const booking = await Booking.findById(bookingId);
    if (!booking || booking.customerEmail !== req.user!.email) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    if (booking.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'This booking has already been paid for.' });
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'bdt',
            unit_amount: Math.round(booking.totalAmount * 100),
            product_data: {
              name: booking.equipmentName,
              description: `RentForge rental (${booking.rentalType}) x${booking.quantity}`,
            },
          },
        },
      ],
      success_url: `${clientUrl()}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientUrl()}/payment/cancel`,
      customer_email: req.user!.email,
      metadata: { bookingId: String(booking._id), customerEmail: req.user!.email },
    });

    booking.stripeSessionId = session.id;
    await booking.save();

    res.json({ url: session.url });
  } catch (error) {
    serverError(res, error, 'Create checkout session failed:');
  }
});

// POST /api/payments/verify { sessionId } -> { message, booking, payment } (idempotent)
router.post('/payments/verify', async (req: AuthRequest, res: Response) => {
  try {
    const stripe = getStripe();
    if (!stripe) return res.status(503).json({ message: NOT_CONFIGURED });

    const { sessionId } = req.body ?? {};
    if (typeof sessionId !== 'string' || !sessionId) {
      return res.status(400).json({ message: 'A sessionId is required.' });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);

    let booking = await Booking.findOne({ stripeSessionId: sessionId });
    if (!booking && session.metadata?.bookingId && isValidId(session.metadata.bookingId)) {
      booking = await Booking.findById(session.metadata.bookingId);
    }
    if (!booking || booking.customerEmail !== req.user!.email) {
      return res.status(404).json({ message: 'Booking not found for this payment session' });
    }

    // Idempotent: already verified once
    if (booking.paymentStatus === 'paid') {
      const payment = await Payment.findOne({ bookingId: booking._id });
      return res.json({ message: 'Payment already verified', booking, payment });
    }

    if (session.payment_status !== 'paid') {
      return res.status(400).json({ message: 'Payment has not been completed yet.' });
    }

    booking.paymentStatus = 'paid';
    booking.bookingStatus = 'confirmed';
    booking.stripeSessionId = sessionId;
    await booking.save();

    let payment;
    try {
      payment = await Payment.create({
        bookingId: booking._id,
        customerEmail: booking.customerEmail,
        ownerEmail: booking.ownerEmail,
        amount: booking.totalAmount,
        currency: session.currency || 'bdt',
        transactionId:
          typeof session.payment_intent === 'string'
            ? session.payment_intent
            : session.payment_intent?.id ?? '',
        status: 'paid',
        paidAt: new Date(),
      });
    } catch (error: any) {
      if (error?.code === 11000) {
        payment = await Payment.findOne({ bookingId: booking._id });
      } else {
        throw error;
      }
    }

    res.json({ message: 'Payment successful. Your booking is confirmed!', booking, payment });
  } catch (error) {
    serverError(res, error, 'Verify payment failed:');
  }
});

export default router;
