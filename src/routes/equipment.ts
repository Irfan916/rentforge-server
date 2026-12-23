import { Router, Request, Response } from 'express';
import { verifyToken, verifyOwner, optionalToken, AuthRequest } from '../middleware/auth';
import { Equipment, CATEGORIES, RENTAL_TYPES, EQUIPMENT_STATUSES } from '../models/Equipment';
import { escapeRegex, isHttpUrl, isValidId, serverError } from '../utils/helpers';

const router = Router();

type EquipmentInput = Record<string, string | number>;

/**
 * Validate equipment fields from a request body. On create (`partial=false`)
 * every brief field is required; on update only the sent fields are checked.
 * Status/owner fields are never taken from the body here.
 */
export const validateEquipmentInput = (
  body: any,
  partial = false
): { data?: EquipmentInput; error?: string } => {
  const data: EquipmentInput = {};
  const has = (key: string) => body?.[key] !== undefined;

  const required = [
    'name', 'description', 'category', 'location', 'rentalPrice',
    'rentalType', 'availableQuantity', 'image',
  ];
  if (!partial) {
    for (const key of required) {
      if (!has(key) || body[key] === '') return { error: `${key} is required.` };
    }
  }

  const textField = (key: string, min: number, max: number, label: string) => {
    if (!has(key)) return null;
    const value = typeof body[key] === 'string' ? body[key].trim() : '';
    if (value.length < min || value.length > max) {
      return `${label} must be between ${min} and ${max} characters.`;
    }
    data[key] = value;
    return null;
  };

  let err: string | null;
  if ((err = textField('name', 3, 120, 'Name'))) return { error: err };
  if ((err = textField('description', 10, 2000, 'Description'))) return { error: err };
  if ((err = textField('location', 2, 150, 'Location'))) return { error: err };
  if ((err = textField('condition', 0, 100, 'Condition'))) return { error: err };
  if ((err = textField('brand', 0, 100, 'Brand'))) return { error: err };
  if ((err = textField('model', 0, 100, 'Model'))) return { error: err };
  if ((err = textField('terms', 0, 2000, 'Terms'))) return { error: err };

  if (has('category')) {
    if (typeof body.category !== 'string' || !(CATEGORIES as readonly string[]).includes(body.category)) {
      return { error: 'Please choose a valid category.' };
    }
    data.category = body.category;
  }

  if (has('rentalType')) {
    if (typeof body.rentalType !== 'string' || !(RENTAL_TYPES as readonly string[]).includes(body.rentalType)) {
      return { error: 'Rental type must be daily, weekly or monthly.' };
    }
    data.rentalType = body.rentalType;
  }

  if (has('rentalPrice')) {
    const price = Number(body.rentalPrice);
    if (!Number.isFinite(price) || price <= 0) {
      return { error: 'Rental price must be greater than 0.' };
    }
    data.rentalPrice = price;
  }

  if (has('availableQuantity')) {
    const quantity = Number(body.availableQuantity);
    if (!Number.isInteger(quantity) || quantity < 0) {
      return { error: 'Available quantity must be a whole number of 0 or more.' };
    }
    data.availableQuantity = quantity;
  }

  if (has('image')) {
    const image = typeof body.image === 'string' ? body.image.trim() : '';
    if (!isHttpUrl(image)) return { error: 'Image must be a valid image URL.' };
    data.image = image;
  }

  return { data };
};

// GET /api/equipment — public, approved only, search/filter/sort/pagination
router.get('/equipment', async (req: Request, res: Response) => {
  try {
    const { search, category, rentalType, minPrice, maxPrice, availability, sort } = req.query;
    const filter: Record<string, any> = { status: 'approved' };

    if (typeof search === 'string' && search.trim()) {
      const pattern = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ name: pattern }, { location: pattern }];
    }
    if (typeof category === 'string' && category) filter.category = category;
    if (typeof rentalType === 'string' && rentalType) filter.rentalType = rentalType;

    const min = Number(minPrice);
    const max = Number(maxPrice);
    if (minPrice !== undefined && Number.isFinite(min)) filter.rentalPrice = { ...filter.rentalPrice, $gte: min };
    if (maxPrice !== undefined && Number.isFinite(max)) filter.rentalPrice = { ...filter.rentalPrice, $lte: max };

    if (availability === 'available') filter.availableQuantity = { $gt: 0 };

    const sortOption: Record<string, 1 | -1> =
      sort === 'price-asc' ? { rentalPrice: 1 }
      : sort === 'price-desc' ? { rentalPrice: -1 }
      : { createdAt: -1 };

    const page = Math.max(1, Math.floor(Number(req.query.page)) || 1);
    const rawLimit = Math.floor(Number(req.query.limit)) || 12;
    const limit = Math.min(Math.max(1, rawLimit), 50);

    const [items, total] = await Promise.all([
      Equipment.find(filter).sort(sortOption).skip((page - 1) * limit).limit(limit),
      Equipment.countDocuments(filter),
    ]);

    res.json({ items, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) });
  } catch (error) {
    serverError(res, error, 'Get equipment failed:');
  }
});

// GET /api/equipment/:id — approved is public; pending/rejected only for owner/admin
router.get('/equipment/:id', optionalToken, async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(404).json({ message: 'Equipment not found' });
    }
    const equipment = await Equipment.findById(req.params.id);
    if (!equipment) return res.status(404).json({ message: 'Equipment not found' });

    if (equipment.status !== 'approved') {
      const isOwner = req.user && req.user.email === equipment.ownerEmail;
      const isAdmin = req.user?.role === 'admin';
      if (!isOwner && !isAdmin) {
        return res.status(404).json({ message: 'Equipment not found' });
      }
    }
    res.json(equipment);
  } catch (error) {
    serverError(res, error, 'Get equipment details failed:');
  }
});

// POST /api/equipment — owner only; new listings always start as pending
router.post('/equipment', verifyToken, verifyOwner, async (req: AuthRequest, res: Response) => {
  try {
    const { data, error } = validateEquipmentInput(req.body);
    if (error || !data) return res.status(400).json({ message: error });

    const equipment = await Equipment.create({
      ...data,
      status: 'pending',
      ownerEmail: req.user!.email,
      ownerName: req.user!.name ?? '',
      ownerImage: req.user!.image ?? '',
    });
    res.status(201).json({ message: 'Equipment submitted for approval', equipment });
  } catch (error) {
    serverError(res, error, 'Create equipment failed:');
  }
});

// GET /api/my-equipment — owner only
router.get('/my-equipment', verifyToken, verifyOwner, async (req: AuthRequest, res: Response) => {
  try {
    const items = await Equipment.find({ ownerEmail: req.user!.email }).sort({ createdAt: -1 });
    res.json(items);
  } catch (error) {
    serverError(res, error, 'Get my equipment failed:');
  }
});

// PATCH /api/equipment/:id — owner (own only, cannot set status) or admin (any, may set status)
router.patch('/equipment/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    if (req.user!.role === 'customer') {
      return res.status(403).json({ message: 'Forbidden: Owner or admin access only' });
    }
    if (!isValidId(req.params.id)) {
      return res.status(404).json({ message: 'Equipment not found' });
    }
    const equipment = await Equipment.findById(req.params.id);
    if (!equipment) return res.status(404).json({ message: 'Equipment not found' });

    const isAdmin = req.user!.role === 'admin';
    if (!isAdmin && equipment.ownerEmail !== req.user!.email) {
      return res.status(403).json({ message: 'Forbidden: You can only edit your own equipment' });
    }

    const { data, error } = validateEquipmentInput(req.body, true);
    if (error || !data) return res.status(400).json({ message: error });

    // Only admins may change the approval status; owners can never touch
    // status or ownership fields.
    if (isAdmin && req.body?.status !== undefined) {
      if (!(EQUIPMENT_STATUSES as readonly string[]).includes(req.body.status)) {
        return res.status(400).json({ message: 'Status must be pending, approved or rejected.' });
      }
      (data as any).status = req.body.status;
    }

    Object.assign(equipment, data);
    await equipment.save();
    res.json({ message: 'Equipment updated successfully', equipment });
  } catch (error) {
    serverError(res, error, 'Update equipment failed:');
  }
});

// DELETE /api/equipment/:id — owner (own only) or admin (any)
router.delete('/equipment/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    if (req.user!.role === 'customer') {
      return res.status(403).json({ message: 'Forbidden: Owner or admin access only' });
    }
    if (!isValidId(req.params.id)) {
      return res.status(404).json({ message: 'Equipment not found' });
    }
    const equipment = await Equipment.findById(req.params.id);
    if (!equipment) return res.status(404).json({ message: 'Equipment not found' });

    if (req.user!.role !== 'admin' && equipment.ownerEmail !== req.user!.email) {
      return res.status(403).json({ message: 'Forbidden: You can only delete your own equipment' });
    }

    await equipment.deleteOne();
    res.json({ message: 'Equipment deleted successfully' });
  } catch (error) {
    serverError(res, error, 'Delete equipment failed:');
  }
});

export default router;
