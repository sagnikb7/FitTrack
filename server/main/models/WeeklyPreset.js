import mongoose from 'mongoose';

const plannedSetSchema = new mongoose.Schema(
  {
    targetReps: { type: Number, required: true },
    targetWeight: { type: Number, default: undefined },
  },
  { _id: false }
);

const plannedExerciseSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    exerciseId: { type: String, required: true },
    exerciseName: { type: String, required: true },
    sets: [plannedSetSchema],
    order: { type: Number, required: true },
  },
  { _id: false }
);

const dayPlanSchema = new mongoose.Schema(
  {
    dayOfWeek: { type: Number, required: true, min: 0, max: 6 },
    exercises: [plannedExerciseSchema],
  },
  { _id: false }
);

const weeklyPresetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    days: [dayPlanSchema],
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.userId;
        return ret;
      },
    },
  }
);

const WeeklyPreset = mongoose.model('WeeklyPreset', weeklyPresetSchema);

export default WeeklyPreset;
