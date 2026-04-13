import { Router } from 'express';
import WorkoutLog from '../models/WorkoutLog.js';
import { workoutLogSchema } from '../validation/schemas.js';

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

// GET /api/data/workout-logs
router.get('/', async (req, res) => {
  try {
    const logs = await WorkoutLog.find({ userId: req.user._id }).sort({ date: -1 });
    res.json(logs.map((l) => l.toJSON()));
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/data/workout-logs
router.post('/', validate(workoutLogSchema), async (req, res) => {
  try {
    const { date, dayOfWeek, exercises, notes, startedAt, completedAt } = req.body;
    const log = await WorkoutLog.create({
      userId: req.user._id,
      date,
      dayOfWeek,
      exercises,
      notes: notes || undefined,
      startedAt,
      completedAt: completedAt || undefined,
    });
    res.status(201).json(log.toJSON());
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/data/workout-logs/:id
router.put('/:id', validate(workoutLogSchema), async (req, res) => {
  try {
    const { date, dayOfWeek, exercises, notes, startedAt, completedAt } = req.body;
    const log = await WorkoutLog.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { date, dayOfWeek, exercises, notes, startedAt, completedAt },
      { new: true, runValidators: true }
    );
    if (!log) return res.status(404).json({ error: 'Workout log not found' });
    res.json(log.toJSON());
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/data/workout-logs/:id
router.delete('/:id', async (req, res) => {
  try {
    const result = await WorkoutLog.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!result) return res.status(404).json({ error: 'Workout log not found' });
    res.json({ message: 'Deleted' });
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
