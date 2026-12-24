import { Router } from 'express';
import * as services from '../controllers/serviceController.js';
import * as monitoring from '../controllers/monitoringController.js';
import { validate } from '../middleware/validate.js';
import { idParams } from '../validators/common.js';
import { createServiceBody, listServicesQuery, updateServiceBody } from '../validators/serviceSchemas.js';

export const serviceRouter = Router();

serviceRouter
  .route('/')
  .get(validate({ query: listServicesQuery }), services.list)
  .post(validate({ body: createServiceBody }), services.create);

serviceRouter
  .route('/:id')
  .get(validate({ params: idParams }), services.getOne)
  .patch(validate({ params: idParams, body: updateServiceBody }), services.update)
  .delete(validate({ params: idParams }), services.remove);

serviceRouter
  .route('/:id/checks')
  .get(validate({ params: idParams }), monitoring.show)
  .post(validate({ params: idParams }), monitoring.checkNow);
