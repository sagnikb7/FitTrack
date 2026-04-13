import Joi from 'joi';
import { GENDERS, EXERCISE_CATEGORIES } from '../../constants.js';

// --- Shared sub-schemas ---

const plannedSetSchema = Joi.object({
  targetReps: Joi.string().required(),
  targetWeight: Joi.number().positive().allow(null).optional(),
});

const plannedExerciseSchema = Joi.object({
  id: Joi.string().required(),
  exerciseId: Joi.string().required(),
  exerciseName: Joi.string().required(),
  sets: Joi.array().items(plannedSetSchema).required(),
  order: Joi.number().integer().min(0).required(),
});

const dayPlanSchema = Joi.object({
  dayOfWeek: Joi.number().integer().min(0).max(6).required(),
  exercises: Joi.array().items(plannedExerciseSchema).required(),
});

const recordedSetSchema = Joi.object({
  reps: Joi.number().integer().allow(null),
  weight: Joi.number().allow(null),
  completed: Joi.boolean().required(),
});

const recordedExerciseSchema = Joi.object({
  id: Joi.string().required(),
  exerciseId: Joi.string().required(),
  exerciseName: Joi.string().required(),
  sets: Joi.array().items(recordedSetSchema).required(),
  wasPlanned: Joi.boolean().required(),
  completed: Joi.boolean().required(),
  order: Joi.number().integer().min(0).required(),
});

// --- Top-level schemas ---

export const profileUpdateSchema = Joi.object({
  firstName: Joi.string().trim().max(50).required(),
  lastName: Joi.string().trim().max(50).required(),
  weight: Joi.number().positive().required(),
  dob: Joi.string().required(),
  gender: Joi.string().valid(...GENDERS).required(),
});

export const customExerciseSchema = Joi.object({
  name: Joi.string().trim().required(),
  category: Joi.string().valid(...EXERCISE_CATEGORIES).required(),
});

export const scheduleSchema = Joi.object({
  id: Joi.string().optional(),
  weekId: Joi.string().required(),
  days: Joi.array().items(dayPlanSchema).required(),
});

export const presetSchema = Joi.object({
  id: Joi.string().optional(),
  name: Joi.string().trim().required(),
  days: Joi.array().items(dayPlanSchema).required(),
});

export const workoutLogSchema = Joi.object({
  id: Joi.string().optional(),
  date: Joi.string().required(),
  dayOfWeek: Joi.number().integer().min(0).max(6).required(),
  exercises: Joi.array().items(recordedExerciseSchema).required(),
  notes: Joi.string().allow('', null).optional(),
  startedAt: Joi.string().required(),
  completedAt: Joi.string().allow(null).optional(),
});
