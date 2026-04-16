import { Router } from 'express';
import { isAuthenticated } from '../auth/index.js';
import { createProfileRoutes } from './routes/profile.routes.js';
import scheduleRoutes from './routes/schedules.routes.js';
import presetRoutes from './routes/presets.routes.js';
import workoutLogRoutes from './routes/workoutLogs.routes.js';

export function configureMainRoutes(app, User) {
  const router = Router();
  router.use(isAuthenticated);

  router.use('/profile', createProfileRoutes(User));
  router.use('/schedules', scheduleRoutes);
  router.use('/presets', presetRoutes);
  router.use('/workout-logs', workoutLogRoutes);

  app.use('/api/data', router);
}
