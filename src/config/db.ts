import mongoose from 'mongoose';

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI as string;
  mongoose.connection.on('connected', () => console.log('MongoDB connected'));
  mongoose.connection.on('error', (err) => console.error('MongoDB connection error:', err));
  mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'));
  await mongoose.connect(uri);
};
