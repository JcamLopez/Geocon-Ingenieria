import { idParamSchema, messageFilterSchema, messageUpdateSchema } from '@geocon/shared';
import { Router } from 'express';
import * as messageController from '../controllers/messageController.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';

export const adminMessagesRouter = Router();

adminMessagesRouter.use(requireAuth);

adminMessagesRouter.get('/', validate(messageFilterSchema, 'query'), messageController.list);
adminMessagesRouter.get('/:id', validate(idParamSchema, 'params'), messageController.get);
adminMessagesRouter.patch(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(messageUpdateSchema),
  messageController.update,
);
adminMessagesRouter.delete('/:id', validate(idParamSchema, 'params'), messageController.remove);
