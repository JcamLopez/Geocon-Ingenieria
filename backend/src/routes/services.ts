import {
  idParamSchema,
  orderSchema,
  serviceCreateSchema,
  serviceFilterSchema,
  serviceUpdateSchema,
} from '@geocon/shared';
import { Router } from 'express';
import * as serviceController from '../controllers/serviceController.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';

export const adminServicesRouter = Router();

adminServicesRouter.use(requireAuth);

adminServicesRouter.get('/', validate(serviceFilterSchema, 'query'), serviceController.list);
adminServicesRouter.post('/', validate(serviceCreateSchema), serviceController.create);
adminServicesRouter.put('/order', validate(orderSchema), serviceController.reorder);
adminServicesRouter.put(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(serviceUpdateSchema),
  serviceController.update,
);
adminServicesRouter.delete('/:id', validate(idParamSchema, 'params'), serviceController.remove);
