import { Router } from 'express';
import * as activities from '../controllers/activityController.js';
import * as dashboard from '../controllers/dashboardController.js';
import { getHealth } from '../controllers/healthController.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { validate } from '../middleware/validate.js';
import { dashboardQuery, listActivitiesQuery } from '../validators/reportingSchemas.js';
import { createAuthRouter } from './authRoutes.js';
import { deploymentRouter } from './deploymentRoutes.js';
import { incidentRouter } from './incidentRoutes.js';
import { serviceRouter } from './serviceRoutes.js';

export function createApiRouter(options) {
  const router = Router();

  router.get('/health', getHealth);
  router.use(requireDatabase);
  router.use('/auth', createAuthRouter(options));

  router.use(authenticate);
  router.use('/services', serviceRouter);
  router.use('/incidents', incidentRouter);
  router.use('/deployments', deploymentRouter);
  router.get('/dashboard', validate({ query: dashboardQuery }), dashboard.show);
  router.get('/activities', validate({ query: listActivitiesQuery }), activities.list);

  return router;
}
