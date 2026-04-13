import { Router } from 'express';
import User from '../../auth/models/User.js';
import { profileUpdateSchema } from '../validation/schemas.js';

function validate(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
    if (error) {
      const messages = error.details.map((d) => d.message);
      return res.status(400).json({ error: messages.join(', ') });
    }
    req.body = value;
    next();
  };
}

function userToProfile(user) {
  return {
    id: user._id.toString(),
    firstName: user.firstName || '',
    lastName: user.lastName || '',
    weight: user.weight ?? 70,
    dob: user.dob ? user.dob.toISOString().split('T')[0] : '',
    gender: user.gender || 'other',
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

const router = Router();

// GET /api/data/profile
router.get('/', async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(userToProfile(user));
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/data/profile
router.put('/', validate(profileUpdateSchema), async (req, res) => {
  try {
    const { firstName, lastName, weight, dob, gender } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { firstName, lastName, weight, dob: new Date(dob), gender },
      { new: true, runValidators: true }
    );

    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(userToProfile(user));
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
