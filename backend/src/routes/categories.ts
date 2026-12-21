import {
  categoryCreateSchema,
  categoryUpdateSchema,
  idParamSchema,
  orderSchema,
} from '@geocon/shared';
import { Router } from 'express';
import * as categoryController from '../controllers/categoryController.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';

export const adminCategoriesRouter = Router();

adminCategoriesRouter.use(requireAuth);

adminCategoriesRouter.get('/', categoryController.list);
adminCategoriesRouter.post('/', validate(categoryCreateSchema), categoryController.create);
adminCategoriesRouter.put('/order', validate(orderSchema), categoryController.reorder);
adminCategoriesRouter.put(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(categoryUpdateSchema),
  categoryController.update,
);
adminCategoriesRouter.delete('/:id', validate(idParamSchema, 'params'), categoryController.remove);
