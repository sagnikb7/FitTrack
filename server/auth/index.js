import session from 'express-session';
import MongoStore from 'connect-mongo';
import passport from 'passport';
import mongoose from 'mongoose';
import { configurePassport } from './config/passport.js';
import { configureMailer } from './utils/mailer.js';
import { createAuthRoutes } from './routes/auth.routes.js';
import { isAuthenticated } from './middleware/isAuthenticated.js';
import { createUserSchema } from './models/User.js';

/**
 * Configure the auth module on an Express app.
 *
 * Requires: MongoDB connection must be established before calling this.
 *
 * Usage:
 *   import { configureAuth } from './auth/index.js';
 *
 *   await mongoose.connect(mongoUri);
 *
 *   const User = configureAuth(app, {
 *     mongoUri: 'mongodb://localhost:27017/myapp', // for session store
 *     sessionSecret: 'keyboard-cat',
 *     clientUrl: 'http://localhost:5173',
 *     appName: 'MyApp',                            // optional, default 'App'
 *     smtp: { host, port, user, pass },             // optional
 *     mountPath: '/api/auth',                       // optional, default '/api/auth'
 *     rateLimit: true,                              // optional, default true. false to disable, or { windowMs, max }
 *     userFields: {                                 // optional, extend User schema
 *       firstName: { type: String, default: null },
 *     },
 *   });
 *
 * @returns {Model} The compiled User model
 */
export function configureAuth(app, options) {
  const {
    mongoUri,
    sessionSecret,
    clientUrl = 'http://localhost:5173',
    appName = 'App',
    smtp,
    mountPath = '/api/auth',
    rateLimit = true,
    userFields = {},
  } = options;

  // Create and compile User model with app-specific fields
  const userSchema = createUserSchema(userFields);
  const User = mongoose.model('User', userSchema);

  // Session with MongoDB store
  const isProd = process.env.NODE_ENV === 'production';
  app.use(
    session({
      secret: sessionSecret,
      resave: false,
      saveUninitialized: false,
      store: MongoStore.create({ mongoUrl: mongoUri }),
      proxy: isProd,
      cookie: {
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        httpOnly: true,
        secure: isProd,
        sameSite: 'lax',
      },
    })
  );

  // Passport
  configurePassport(User);
  app.use(passport.initialize());
  app.use(passport.session());

  // Mailer (optional — degrades gracefully)
  if (smtp?.host && smtp?.user && smtp?.pass) {
    configureMailer(smtp);
  }

  // Mount auth routes
  const rateLimitOpts = rateLimit === true ? {} : rateLimit || false;
  const authRoutes = createAuthRoutes(User, clientUrl, appName, rateLimitOpts);
  app.use(mountPath, authRoutes);

  return User;
}

export { isAuthenticated };
