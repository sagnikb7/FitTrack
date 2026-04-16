import { Router } from 'express';
import { profileUpdateSchema, onboardingSchema } from '../validation/schemas.js';
import { validate } from '../validation/helper.js';

function capitalize(str) {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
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

export function createProfileRoutes(User) {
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
        { firstName: capitalize(firstName), lastName: capitalize(lastName), weight, dob: new Date(dob), gender },
        { new: true, runValidators: true }
      );

      if (!user) return res.status(404).json({ error: 'User not found' });
      res.json(userToProfile(user));
    } catch {
      res.status(500).json({ error: 'Server error' });
    }
  });

  // POST /api/data/profile/onboarding
  router.post('/onboarding', validate(onboardingSchema), async (req, res) => {
    try {
      const { firstName, lastName, dob, gender, weight } = req.body;

      const user = await User.findByIdAndUpdate(
        req.user._id,
        { firstName: capitalize(firstName), lastName: capitalize(lastName), dob, gender, weight, onboardingComplete: true },
        { new: true, runValidators: true }
      );

      res.json({ user: user.toSafeObject() });
    } catch {
      res.status(500).json({ error: 'Server error' });
    }
  });

  return router;
}
