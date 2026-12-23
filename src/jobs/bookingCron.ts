import cron from 'node-cron';
import { Booking } from '../models/Booking';

/** Move confirmed bookings whose end date has passed to `completed`. */
export const completeExpiredBookings = async (): Promise<number> => {
  const result = await Booking.updateMany(
    { bookingStatus: 'confirmed', endDate: { $lt: new Date() } },
    { $set: { bookingStatus: 'completed' } }
  );
  if (result.modifiedCount > 0) {
    console.log(`Booking cron: marked ${result.modifiedCount} booking(s) as completed`);
  }
  return result.modifiedCount;
};

export const startBookingCron = () => {
  // Run once on startup, then every day at midnight
  completeExpiredBookings().catch((err) => console.error('Booking cron (startup) failed:', err));
  cron.schedule('0 0 * * *', () => {
    completeExpiredBookings().catch((err) => console.error('Booking cron failed:', err));
  });
};
