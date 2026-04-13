import mongoose from 'mongoose';
import { EXERCISE_CATEGORIES } from '../../constants.js';

const customExerciseSchema = new mongoose.Schema(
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
    category: {
      type: String,
      required: true,
      enum: EXERCISE_CATEGORIES,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        ret.isCustom = true;
        delete ret._id;
        delete ret.__v;
        delete ret.userId;
        delete ret.createdAt;
        delete ret.updatedAt;
        return ret;
      },
    },
  }
);

const CustomExercise = mongoose.model('CustomExercise', customExerciseSchema);

export default CustomExercise;
