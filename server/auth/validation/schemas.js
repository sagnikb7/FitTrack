import Joi from 'joi';
import { GENDERS } from '../../constants.js';

const passwordRule = Joi.string()
  .min(8)
  .pattern(/[A-Z]/, 'uppercase letter')
  .pattern(/[0-9]/, 'digit')
  .messages({
    'string.min': 'Password must be at least 8 characters',
    'string.pattern.name': 'Password must contain at least one {#name}',
    'any.required': 'Password is required',
  });

export const registerSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Invalid email format',
    'any.required': 'Email is required',
  }),
  password: passwordRule.required(),
  confirmPassword: Joi.string().valid(Joi.ref('password')).required().messages({
    'any.only': 'Passwords do not match',
    'any.required': 'Confirm password is required',
  }),
});

export const loginSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Invalid email format',
    'any.required': 'Email is required',
  }),
  password: Joi.string().required().messages({
    'any.required': 'Password is required',
  }),
});

export const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Invalid email format',
    'any.required': 'Email is required',
  }),
});

export const resetPasswordSchema = Joi.object({
  token: Joi.string().required().messages({
    'any.required': 'Token is required',
  }),
  password: passwordRule.required(),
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
});
