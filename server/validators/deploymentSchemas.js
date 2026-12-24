import { z } from 'zod';
import {
  DEPLOYMENT_STATUSES,
  ENVIRONMENTS,
  FINAL_DEPLOYMENT_STATUSES,
} from '../utils/constants.js';
import { listQuery, objectId, oneOf, optionalText, requiredText, search } from './common.js';

const SEMANTIC_VERSION = /^v?\d+\.\d+\.\d+(-[\w.-]+)?(\+[\w.-]+)?$/;

export const createDeploymentBody = z.object({
  service: objectId,
  version: requiredText(50).regex(SEMANTIC_VERSION, 'Must look like 1.4.2 or v1.4.2-beta.1'),
  environment: oneOf(ENVIRONMENTS),
  status: oneOf(DEPLOYMENT_STATUSES).default('In Progress'),
  notes: optionalText(500).optional(),
});

export const completeDeploymentBody = z.object({
  status: oneOf(FINAL_DEPLOYMENT_STATUSES),
});

export const listDeploymentsQuery = listQuery.extend({
  search,
  status: oneOf(DEPLOYMENT_STATUSES).optional(),
  environment: oneOf(ENVIRONMENTS).optional(),
  service: objectId.optional(),
});
