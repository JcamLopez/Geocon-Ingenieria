import {
  idParamSchema,
  userCreateSchema,
  userResetPasswordSchema,
  userStatusSchema,
} from '@geocon/shared';
import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';

export const usersRouter = Router();

usersRouter.use(requireAuth);

usersRouter.get('/', userController.list);
usersRouter.post('/', validate(userCreateSchema), userController.create);
usersRouter.patch(
  '/:id',
  requireRole('SUPER_ADMIN'),
  validate(idParamSchema, 'params'),
  validate(userStatusSchema),
  userController.setStatus,
);
usersRouter.put(
  '/:id/password',
  requireRole('SUPER_ADMIN'),
  validate(idParamSchema, 'params'),
  validate(userResetPasswordSchema),
  userController.resetPassword,
);
