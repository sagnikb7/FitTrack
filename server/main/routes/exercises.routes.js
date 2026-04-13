import { Router } from 'express';
import CustomExercise from '../models/CustomExercise.js';
import { customExerciseSchema } from '../validation/schemas.js';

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

const router = Router();

// GET /api/data/exercises
router.get('/', async (req, res) => {
  try {
    const exercises = await CustomExercise.find({ userId: req.user._id });
    res.json(exercises.map((e) => e.toJSON()));
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/data/exercises
router.post('/', validate(customExerciseSchema), async (req, res) => {
  try {
    const exercise = await CustomExercise.create({
      ...req.body,
      userId: req.user._id,
    });
    res.status(201).json(exercise.toJSON());
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/data/exercises/:id
router.delete('/:id', async (req, res) => {
  try {
    const result = await CustomExercise.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!result) return res.status(404).json({ error: 'Exercise not found' });
    res.json({ message: 'Deleted' });
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
