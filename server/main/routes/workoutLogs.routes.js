import { Router } from 'express';
import WorkoutLog from '../models/WorkoutLog.js';
import { workoutLogSchema } from '../validation/schemas.js';
import { validate } from '../validation/helper.js';
import { RECORD_WORKOUT_WINDOW_DAYS } from '../../constants.js';

const router = Router();

// GET /api/data/workout-logs?from=YYYY-MM-DD&to=YYYY-MM-DD
router.get('/', async (req, res) => {
  try {
    const query = { userId: req.user._id };

    const { from, to } = req.query;
    if (from || to) {
      query.date = {};
      if (from) query.date.$gte = from;
      if (to) query.date.$lte = to;
    }

    const logs = await WorkoutLog.find(query).sort({ date: -1 });
    res.json(logs.map((l) => l.toJSON()));
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/data/workout-logs
router.post('/', validate(workoutLogSchema), async (req, res) => {
  try {
    const { date, dayOfWeek, exercises, notes, startedAt, completedAt } = req.body;

    // Enforce date window: no future dates, no older than RECORD_WORKOUT_WINDOW_DAYS
    const logDate = new Date(date + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const minDate = new Date(today);
    minDate.setDate(minDate.getDate() - RECORD_WORKOUT_WINDOW_DAYS);

    if (logDate > today) {
      return res.status(400).json({ error: 'Cannot record a workout in the future' });
    }
    if (logDate < minDate) {
      return res.status(400).json({ error: `Cannot record a workout older than ${RECORD_WORKOUT_WINDOW_DAYS} days` });
    }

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
