import mongoose from 'mongoose';

const recordedSetSchema = new mongoose.Schema(
  {
    reps: { type: Number, default: null },
    weight: { type: Number, default: null },
    completed: { type: Boolean, default: false },
  },
  { _id: false }
);

const recordedExerciseSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    exerciseId: { type: String, required: true },
    exerciseName: { type: String, required: true },
    sets: [recordedSetSchema],
    wasPlanned: { type: Boolean, default: false },
    completed: { type: Boolean, default: false },
    order: { type: Number, required: true },
  },
  { _id: false }
);

const workoutLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    date: {
      type: String,
      required: true,
    },
    dayOfWeek: {
      type: Number,
      required: true,
      min: 0,
      max: 6,
    },
    exercises: [recordedExerciseSchema],
    notes: {
      type: String,
      default: undefined,
    },
    startedAt: {
      type: String,
      required: true,
    },
    completedAt: {
      type: String,
      default: undefined,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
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

workoutLogSchema.index({ userId: 1, date: 1 });

const WorkoutLog = mongoose.model('WorkoutLog', workoutLogSchema);

export default WorkoutLog;
