import {
  externalMediaSchema,
  idParamSchema,
  mediaParamsSchema,
  mediaUpdateSchema,
  orderSchema,
  projectCreateSchema,
  projectFilterSchema,
  projectFlagsSchema,
  projectUpdateSchema,
} from '@geocon/shared';
import { Router } from 'express';
import * as projectController from '../controllers/projectController.js';
import { requireAuth } from '../middlewares/auth.js';
import { uploadMedia } from '../middlewares/upload.js';
import { validate } from '../middlewares/validate.js';

export const adminProjectsRouter = Router();

adminProjectsRouter.use(requireAuth);

const id = validate(idParamSchema, 'params');
const mediaId = validate(mediaParamsSchema, 'params');

adminProjectsRouter.get('/', validate(projectFilterSchema, 'query'), projectController.list);
adminProjectsRouter.post('/', validate(projectCreateSchema), projectController.create);
adminProjectsRouter.get('/:id', id, projectController.get);
adminProjectsRouter.put('/:id', id, validate(projectUpdateSchema), projectController.update);
adminProjectsRouter.patch('/:id', id, validate(projectFlagsSchema), projectController.updateFlags);
adminProjectsRouter.delete('/:id', id, projectController.remove);

adminProjectsRouter.post('/:id/media', id, ...uploadMedia, projectController.uploadMedia);
adminProjectsRouter.post(
  '/:id/media/external',
  id,
  validate(externalMediaSchema),
  projectController.addExternalMedia,
);
// Antes que /:id/media/:mediaId
adminProjectsRouter.put(
  '/:id/media/order',
  id,
  validate(orderSchema),
  projectController.reorderMedia,
);
adminProjectsRouter.patch(
  '/:id/media/:mediaId',
  mediaId,
  validate(mediaUpdateSchema),
  projectController.updateMedia,
);
adminProjectsRouter.delete('/:id/media/:mediaId', mediaId, projectController.removeMedia);
