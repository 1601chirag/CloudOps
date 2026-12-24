import { Router } from 'express';
import * as incidents from '../controllers/incidentController.js';
import { validate } from '../middleware/validate.js';
import { idParams } from '../validators/common.js';
import {
  createIncidentBody,
  listIncidentsQuery,
  updateIncidentBody,
} from '../validators/incidentSchemas.js';

export const incidentRouter = Router();

incidentRouter
  .route('/')
  .get(validate({ query: listIncidentsQuery }), incidents.list)
  .post(validate({ body: createIncidentBody }), incidents.create);

incidentRouter
  .route('/:id')
  .get(validate({ params: idParams }), incidents.getOne)
  .patch(validate({ params: idParams, body: updateIncidentBody }), incidents.update)
  .delete(validate({ params: idParams }), incidents.remove);
