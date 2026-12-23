import { Router, Request, Response } from 'express';
import { Equipment } from '../models/Equipment';
import { Review } from '../models/Review';
import { seedDatabase } from '../seed';
import { serverError } from '../utils/helpers';

const router = Router();

// POST /api/seed/bootstrap
// One-time production bootstrap: seeds starter equipment/reviews and promotes
// ADMIN_EMAIL to admin, but only while the catalogue is still empty. Once any
// equipment or review exists it refuses to run again.
router.post('/seed/bootstrap', async (req: Request, res: Response) => {
  try {
    const [equipment, reviews] = await Promise.all([
      Equipment.countDocuments(),
      Review.countDocuments(),
    ]);
    if (equipment > 0 || reviews > 0) {
      return res.status(409).json({
        message: 'Database already seeded — bootstrap is disabled.',
        equipment,
        reviews,
      });
    }
    const summary = await seedDatabase();
    return res.status(201).json({ message: 'Seed complete.', ...summary });
  } catch (error) {
    return serverError(res, error, 'seed bootstrap');
  }
});

export default router;
