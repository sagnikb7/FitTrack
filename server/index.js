import { config } from 'dotenv';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';

import { connectDB } from './core/db.js';
import { configureAuth } from './auth/index.js';
import { configureMainRoutes } from './main/index.js';
import { GENDERS } from './constants.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 3001;
const isProd = process.env.NODE_ENV === 'production';

// Render (and similar PaaS) terminate TLS at the reverse proxy.
// Without this, Express sees plain HTTP and won't set secure cookies.
if (isProd) app.set('trust proxy', 1);

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// CORS — only needed in dev when Vite runs on a separate port
if (!isProd) {
  app.use(
    cors({
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    })
  );
}

// Connect to database (before auth module)
await connectDB(process.env.MONGO_URI);

// Auth module with app-specific user fields
const User = configureAuth(app, {
  mongoUri: process.env.MONGO_URI,
  sessionSecret: process.env.SESSION_SECRET,
  clientUrl: process.env.CLIENT_URL,
  appName: 'FitTrack',
  smtp: {
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  userFields: {
    firstName: { type: String, trim: true, maxlength: 50, default: null },
    lastName: { type: String, trim: true, maxlength: 50, default: null },
    dob: { type: Date, default: null },
    gender: { type: String, enum: [...GENDERS, null], default: null },
    weight: { type: Number, default: null },
    onboardingComplete: { type: Boolean, default: false },
  },
});

// Data routes (schedules, exercises, presets, workout logs, profile)
configureMainRoutes(app, User);

// Health check — Render pings this to verify the service is ready for traffic.
// Returns 200 if MongoDB is connected, 503 otherwise (must respond within 5s).
app.get('/api/health', async (_req, res) => {
  try {
    await mongoose.connection.db.admin().ping();
    res.json({ status: 'ok' });
  } catch {
    res.status(503).json({ status: 'unhealthy', error: 'database unreachable' });
  }
});

// In production, serve the built frontend
if (isProd) {
  console.log('Running in production mode');
  const distPath = path.join(__dirname, '..', 'dist');
  app.use(express.static(distPath));

  // SPA fallback — any non-API route serves index.html
  app.get('{*path}', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  if (isProd) {
    console.log(`Serving frontend from ../dist`);
  }
});
