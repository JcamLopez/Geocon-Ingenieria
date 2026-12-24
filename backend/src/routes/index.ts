import {
  contactMessageSchema,
  publicProjectFilterSchema,
  serviceFilterSchema,
  slugParamSchema,
} from '@geocon/shared';
import { Router } from 'express';
import * as categoryController from '../controllers/categoryController.js';
import * as contactController from '../controllers/contactController.js';
import * as dashboardController from '../controllers/dashboardController.js';
import { healthController } from '../controllers/healthController.js';
import * as projectController from '../controllers/projectController.js';
import * as serviceController from '../controllers/serviceController.js';
import * as siteConfigController from '../controllers/siteConfigController.js';
import { requireAuth } from '../middlewares/auth.js';
import { contactRateLimit } from '../middlewares/rateLimit.js';
import { validate } from '../middlewares/validate.js';
import { authRouter } from './auth.js';
import { adminCategoriesRouter } from './categories.js';
import { adminMessagesRouter } from './messages.js';
import { adminProjectsRouter } from './projects.js';
import { adminServicesRouter } from './services.js';
import { adminSiteConfigRouter } from './siteConfig.js';
import { usersRouter } from './users.js';

export const router = Router();

router.get('/health', healthController);
router.get('/categories', categoryController.listPublic);
router.get('/projects', validate(publicProjectFilterSchema, 'query'), projectController.listPublic);
router.get('/projects/:slug', validate(slugParamSchema, 'params'), projectController.getPublic);
router.get('/services', validate(serviceFilterSchema, 'query'), serviceController.listPublic);
router.get('/site-config', siteConfigController.getPublic);
router.post('/contact', contactRateLimit, validate(contactMessageSchema), contactController.create);
router.use('/auth', authRouter);
router.get('/admin/dashboard', requireAuth, dashboardController.getSummary);
router.use('/admin/messages', adminMessagesRouter);
router.use('/admin/site-config', adminSiteConfigRouter);
router.use('/admin/users', usersRouter);
router.use('/admin/categories', adminCategoriesRouter);
router.use('/admin/services', adminServicesRouter);
router.use('/admin/projects', adminProjectsRouter);
