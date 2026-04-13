import { Router } from 'express';
import passport from 'passport';
import User from '../models/User.js';
import { isAuthenticated } from '../middleware/isAuthenticated.js';
import { generateResetToken, hashToken } from '../utils/token.js';
import { sendResetEmail } from '../utils/mailer.js';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  onboardingSchema,
} from '../validation/schemas.js';

const RESET_TOKEN_EXPIRY_MS = 60 * 60 * 1000; // 1 hour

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

export function createAuthRoutes(clientUrl) {
  const router = Router();

  // Register
  router.post('/register', validate(registerSchema), async (req, res) => {
    try {
      const { email, password } = req.body;

      const existing = await User.findOne({ email: email.toLowerCase() });
      if (existing) {
        return res.status(409).json({ error: 'Email already registered' });
      }

      const user = await User.create({ email, password });

      req.login(user, (err) => {
        if (err) return res.status(500).json({ error: 'Login after register failed' });
        res.status(201).json({ user: user.toSafeObject() });
      });
    } catch (err) {
      if (err.name === 'ValidationError') {
        const messages = Object.values(err.errors).map((e) => e.message);
        return res.status(400).json({ error: messages.join(', ') });
      }
      res.status(500).json({ error: 'Server error' });
    }
  });

  // Login
  router.post('/login', validate(loginSchema), (req, res, next) => {
    passport.authenticate('local', (err, user, info) => {
      if (err) return res.status(500).json({ error: 'Server error' });
      if (!user) return res.status(401).json({ error: info?.message || 'Invalid credentials' });

      req.login(user, (err) => {
        if (err) return res.status(500).json({ error: 'Login failed' });
        res.json({ user: user.toSafeObject() });
      });
    })(req, res, next);
  });

  // Logout
  router.post('/logout', (req, res) => {
    req.logout((err) => {
      if (err) return res.status(500).json({ error: 'Logout failed' });
      req.session.destroy((err) => {
        if (err) return res.status(500).json({ error: 'Session destroy failed' });
        res.clearCookie('connect.sid');
        res.json({ message: 'Logged out' });
      });
    });
  });

  // Get current user
  router.get('/me', isAuthenticated, (req, res) => {
    res.json({ user: req.user.toSafeObject() });
  });

  // Complete onboarding
  router.post('/onboarding', isAuthenticated, validate(onboardingSchema), async (req, res) => {
    try {
      const { firstName, lastName, dob, gender } = req.body;

      const user = await User.findByIdAndUpdate(
        req.user._id,
        { firstName, lastName, dob, gender, onboardingComplete: true },
        { new: true, runValidators: true }
      );

      res.json({ user: user.toSafeObject() });
    } catch {
      res.status(500).json({ error: 'Server error' });
    }
  });

  // Forgot password
  router.post('/forgot-password', validate(forgotPasswordSchema), async (req, res) => {
    try {
      const { email } = req.body;
      const user = await User.findOne({ email: email.toLowerCase() });

      // Always return success to prevent email enumeration
      if (!user) {
        return res.json({ message: 'If that email exists, a reset link has been sent' });
      }

      const rawToken = generateResetToken();
      user.resetToken = hashToken(rawToken);
      user.resetTokenExpiry = new Date(Date.now() + RESET_TOKEN_EXPIRY_MS);
      await user.save();

      const resetUrl = `${clientUrl}/#/reset-password?token=${rawToken}`;
      await sendResetEmail(user.email, resetUrl);

      res.json({ message: 'If that email exists, a reset link has been sent' });
    } catch {
      res.status(500).json({ error: 'Server error' });
    }
  });

  // Reset password
  router.post('/reset-password', validate(resetPasswordSchema), async (req, res) => {
    try {
      const { token, password } = req.body;

      const hashedToken = hashToken(token);
      const user = await User.findOne({
        resetToken: hashedToken,
        resetTokenExpiry: { $gt: new Date() },
      });

      if (!user) {
        return res.status(400).json({ error: 'Invalid or expired reset token' });
      }

      user.password = password;
      user.resetToken = null;
      user.resetTokenExpiry = null;
      await user.save();

      res.json({ message: 'Password reset successful' });
    } catch {
      res.status(500).json({ error: 'Server error' });
    }
  });

  return router;
}
