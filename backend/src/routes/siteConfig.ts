import { siteConfigSchema } from '@geocon/shared';
import { Router } from 'express';
import * as siteConfigController from '../controllers/siteConfigController.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';

export const adminSiteConfigRouter = Router();

adminSiteConfigRouter.use(requireAuth);

adminSiteConfigRouter.get('/', siteConfigController.get);
adminSiteConfigRouter.put('/', validate(siteConfigSchema), siteConfigController.update);
