import { Router } from 'express';
import * as deployments from '../controllers/deploymentController.js';
import { validate } from '../middleware/validate.js';
import { idParams } from '../validators/common.js';
import {
  completeDeploymentBody,
  createDeploymentBody,
  listDeploymentsQuery,
} from '../validators/deploymentSchemas.js';

export const deploymentRouter = Router();

deploymentRouter
  .route('/')
  .get(validate({ query: listDeploymentsQuery }), deployments.list)
  .post(validate({ body: createDeploymentBody }), deployments.create);

deploymentRouter
  .route('/:id')
  .get(validate({ params: idParams }), deployments.getOne)
  .patch(validate({ params: idParams, body: completeDeploymentBody }), deployments.complete);
