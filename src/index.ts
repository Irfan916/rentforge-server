import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/db';
import { startBookingCron } from './jobs/bookingCron';
import publicRoutes from './routes/public';
import profileRoutes from './routes/profile';
import equipmentRoutes from './routes/equipment';
import customerRoutes from './routes/customer';
import paymentRoutes from './routes/payments';
import ownerRoutes from './routes/owner';
import adminRoutes from './routes/admin';
import seedRoutes from './routes/seed';

dotenv.config();

const requiredEnv = ['MONGODB_URI', 'JWKS_URL', 'AUTH_ISSUER'];
const missingEnv = requiredEnv.filter((key) => !process.env[key]);
if (missingEnv.length > 0) {
  console.error(`Missing environment variables: ${missingEnv.join(', ')}`);
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''));
if (process.env.NODE_ENV !== 'production' && !allowedOrigins.includes('http://localhost:3000')) {
  allowedOrigins.push('http://localhost:3000');
}

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());

app.get('/', (req: Request, res: Response) => {
  res.status(200).json({ message: 'RentForge Server is running!' });
});

app.use('/api', publicRoutes);
app.use('/api', profileRoutes);
app.use('/api', equipmentRoutes);
app.use('/api', customerRoutes);
app.use('/api', paymentRoutes);
app.use('/api', ownerRoutes);
app.use('/api', adminRoutes);
app.use('/api', seedRoutes);

// 404 for unknown API routes
app.use((req: Request, res: Response) => {
  res.status(404).json({ message: 'Route not found' });
});

// Error handler (e.g. malformed JSON bodies)
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled error:', err);
  const status = err?.type === 'entity.parse.failed' ? 400 : err?.status ?? 500;
  res.status(status).json({
    message: status === 400 ? 'Invalid request body' : 'Server error',
  });
});

const start = async () => {
  await connectDB();
  startBookingCron();
  app.listen(PORT, () => {
    console.log(`RentForge server listening on port ${PORT}`);
  });
};

start().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

export default app;
