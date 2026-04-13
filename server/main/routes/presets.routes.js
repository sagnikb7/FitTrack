import { Router } from 'express';
import WeeklyPreset from '../models/WeeklyPreset.js';
import { presetSchema } from '../validation/schemas.js';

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

// GET /api/data/presets
router.get('/', async (req, res) => {
  try {
    const presets = await WeeklyPreset.find({ userId: req.user._id });
    res.json(presets.map((p) => p.toJSON()));
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/data/presets (upsert)
router.put('/', validate(presetSchema), async (req, res) => {
  try {
    const { id, name, days } = req.body;

    let preset;
    if (id) {
      preset = await WeeklyPreset.findOneAndUpdate(
        { _id: id, userId: req.user._id },
        { name, days },
        { new: true, runValidators: true }
      );
    }

    if (!preset) {
      preset = await WeeklyPreset.create({
        name,
        days,
        userId: req.user._id,
      });
    }

    res.json(preset.toJSON());
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/data/presets/:id
router.delete('/:id', async (req, res) => {
  try {
    const result = await WeeklyPreset.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!result) return res.status(404).json({ error: 'Preset not found' });
    res.json({ message: 'Deleted' });
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
