import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

const SALT_ROUNDS = 12;
const SENSITIVE_FIELDS = ['password', 'resetToken', 'resetTokenExpiry', '__v'];

/**
 * Create a User schema with optional extra fields.
 *
 * Base auth fields: email, password, resetToken, resetTokenExpiry, timestamps.
 * Pass app-specific fields (e.g. firstName, dob) via `extraFields`.
 */
export function createUserSchema(extraFields = {}) {
  const schema = new mongoose.Schema(
    {
      email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
        trim: true,
        match: [/^\S+@\S+\.\S+$/, 'Invalid email format'],
      },
      password: {
        type: String,
        required: [true, 'Password is required'],
        minlength: [8, 'Password must be at least 8 characters'],
      },
      resetToken: {
        type: String,
        default: null,
      },
      resetTokenExpiry: {
        type: Date,
        default: null,
      },
      ...extraFields,
    },
    { timestamps: true }
  );

  schema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();
    this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
    next();
  });

  schema.methods.comparePassword = function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
  };

  schema.methods.toSafeObject = function () {
    const obj = this.toObject();
    for (const field of SENSITIVE_FIELDS) {
      delete obj[field];
    }
    obj.id = obj._id;
    delete obj._id;
    return obj;
  };

  return schema;
}
