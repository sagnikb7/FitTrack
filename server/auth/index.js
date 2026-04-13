import session from 'express-session';
import MongoStore from 'connect-mongo';
import passport from 'passport';
import { connectDB } from '../core/db.js';
import { configurePassport } from './config/passport.js';
import { configureMailer } from './utils/mailer.js';
import { createAuthRoutes } from './routes/auth.routes.js';
import { isAuthenticated } from './middleware/isAuthenticated.js';
import User from './models/User.js';

/**
 * Configure the full auth module on an Express app.
 *
 * Usage:
 *   import { configureAuth } from './auth/index.js';
 *
 *   await configureAuth(app, {
 *     mongoUri: 'mongodb://localhost:27017/myapp',
 *     sessionSecret: 'keyboard-cat',
 *     clientUrl: 'http://localhost:5173',
 *     smtp: { host, port, user, pass },  // optional
 *     mountPath: '/api/auth',             // optional, default '/api/auth'
 *   });
 */
export async function configureAuth(app, options) {
  const {
    mongoUri,
    sessionSecret,
    clientUrl = 'http://localhost:5173',
    smtp,
    mountPath = '/api/auth',
  } = options;

  // Connect to MongoDB
  await connectDB(mongoUri);

  // Session with MongoDB store
  app.use(
    session({
      secret: sessionSecret,
      resave: false,
      saveUninitialized: false,
      store: MongoStore.create({ mongoUrl: mongoUri }),
      cookie: {
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      },
    })
  );

  // Passport
  configurePassport();
  app.use(passport.initialize());
  app.use(passport.session());

  // Mailer (optional — degrades gracefully)
  if (smtp?.host && smtp?.user && smtp?.pass) {
    configureMailer(smtp);
  }

  // Mount auth routes
  const authRoutes = createAuthRoutes(clientUrl);
  app.use(mountPath, authRoutes);
}

export { isAuthenticated, User };
