import { Router } from 'express';
import WeeklySchedule from '../models/WeeklySchedule.js';
import { scheduleSchema } from '../validation/schemas.js';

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

// GET /api/data/schedules
router.get('/', async (req, res) => {
  try {
    const schedules = await WeeklySchedule.find({ userId: req.user._id }).sort({ weekId: -1 });
    res.json(schedules.map((s) => s.toJSON()));
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/data/schedules/week/:weekId
router.get('/week/:weekId', async (req, res) => {
  try {
    const schedule = await WeeklySchedule.findOne({
      userId: req.user._id,
      weekId: req.params.weekId,
    });
    res.json(schedule ? schedule.toJSON() : null);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/data/schedules (upsert by userId + weekId)
router.put('/', validate(scheduleSchema), async (req, res) => {
  try {
    const { weekId, days } = req.body;
    const schedule = await WeeklySchedule.findOneAndUpdate(
      { userId: req.user._id, weekId },
      { days },
      { new: true, upsert: true, runValidators: true }
    );
    res.json(schedule.toJSON());
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/data/schedules/:id
router.delete('/:id', async (req, res) => {
  try {
    const result = await WeeklySchedule.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!result) return res.status(404).json({ error: 'Schedule not found' });
    res.json({ message: 'Deleted' });
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
