import { Router, Response } from 'express';
import { verifyToken, AuthRequest } from '../middleware/auth';
import { User, toPublicUser } from '../models/User';
import { isHttpUrl, serverError } from '../utils/helpers';

const router = Router();

// GET /api/profile
router.get('/profile', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const user: any = await User.findOne({ email: req.user!.email }).lean();
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(toPublicUser(user));
  } catch (error) {
    serverError(res, error, 'Get profile failed:');
  }
});

// PATCH /api/profile — name/image/phone/address only; role and email can never change here
router.patch('/profile', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const body = req.body ?? {};
    const updates: Record<string, string> = {};

    if (body.name !== undefined) {
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      if (name.length < 2 || name.length > 100) {
        return res.status(400).json({ message: 'Name must be between 2 and 100 characters.' });
      }
      updates.name = name;
    }
    if (body.image !== undefined) {
      const image = typeof body.image === 'string' ? body.image.trim() : '';
      if (image && !isHttpUrl(image)) {
        return res.status(400).json({ message: 'Image must be a valid image URL.' });
      }
      updates.image = image;
    }
    if (body.phone !== undefined) {
      const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
      if (phone.length > 30) return res.status(400).json({ message: 'Phone number is too long.' });
      updates.phone = phone;
    }
    if (body.address !== undefined) {
      const address = typeof body.address === 'string' ? body.address.trim() : '';
      if (address.length > 300) return res.status(400).json({ message: 'Address is too long.' });
      updates.address = address;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: 'Nothing to update.' });
    }

    const user: any = await User.findOneAndUpdate(
      { email: req.user!.email },
      { $set: updates },
      { new: true }
    ).lean();
    if (!user) return res.status(404).json({ message: 'User not found' });

    res.json({ message: 'Profile updated successfully', user: toPublicUser(user) });
  } catch (error) {
    serverError(res, error, 'Update profile failed:');
  }
});

export default router;
