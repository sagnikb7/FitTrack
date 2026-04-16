import Joi from 'joi';
import { GENDERS, EXERCISE_CATEGORIES } from '../../constants.js';

// --- Shared sub-schemas ---

const plannedSetSchema = Joi.object({
  targetReps: Joi.number().integer().positive().required(),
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

export const scheduleSchema = Joi.object({
  id: Joi.string().optional(),
  weekId: Joi.string().required(),
  days: Joi.array().items(dayPlanSchema).required(),
});

export const presetSchema = Joi.object({
  id: Joi.string().optional(),
  name: Joi.string().trim().pattern(/^[a-zA-Z0-9 ]+$/).max(50).required().messages({
    'string.pattern.base': 'Preset name must contain only letters, numbers, and spaces',
    'string.max': 'Preset name must be at most 50 characters',
  }),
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

export const onboardingSchema = Joi.object({
  firstName: Joi.string().trim().max(50).required().messages({
    'any.required': 'First name is required',
    'string.max': 'First name must be at most 50 characters',
  }),
  lastName: Joi.string().trim().max(50).required().messages({
    'any.required': 'Last name is required',
    'string.max': 'Last name must be at most 50 characters',
  }),
  dob: Joi.date().iso().max('now').required().messages({
    'any.required': 'Date of birth is required',
    'date.max': 'Date of birth cannot be in the future',
  }),
  gender: Joi.string()
    .valid(...GENDERS)
    .required()
    .messages({
      'any.only': 'Gender must be male, female, other, or prefer-not-to-say',
      'any.required': 'Gender is required',
    }),
  weight: Joi.number().positive().max(500).required().messages({
    'any.required': 'Weight is required',
    'number.positive': 'Weight must be a positive number',
    'number.max': 'Weight must be at most 500 kg',
  }),
});
