import { serviceFilterSchema } from '@geocon/shared';
import { Router } from 'express';
import * as categoryController from '../controllers/categoryController.js';
import { healthController } from '../controllers/healthController.js';
import * as serviceController from '../controllers/serviceController.js';
import { validate } from '../middlewares/validate.js';
import { authRouter } from './auth.js';
import { adminCategoriesRouter } from './categories.js';
import { adminServicesRouter } from './services.js';
import { usersRouter } from './users.js';

export const router = Router();

router.get('/health', healthController);
router.get('/categories', categoryController.listPublic);
router.get('/services', validate(serviceFilterSchema, 'query'), serviceController.listPublic);
router.use('/auth', authRouter);
router.use('/admin/users', usersRouter);
router.use('/admin/categories', adminCategoriesRouter);
router.use('/admin/services', adminServicesRouter);
