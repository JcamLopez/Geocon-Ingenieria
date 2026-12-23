import { changePasswordSchema, loginSchema, updateProfileSchema } from '@geocon/shared';
import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { requireAuth } from '../middlewares/auth.js';
import { loginRateLimit } from '../middlewares/rateLimit.js';
import { validate } from '../middlewares/validate.js';

export const authRouter = Router();

authRouter.post('/login', loginRateLimit, validate(loginSchema), authController.login);
authRouter.post('/logout', requireAuth, authController.logout);
authRouter.get('/me', requireAuth, authController.me);
authRouter.patch('/me', requireAuth, validate(updateProfileSchema), authController.updateProfile);
authRouter.put(
  '/password',
  requireAuth,
  validate(changePasswordSchema),
  authController.changePassword,
);
