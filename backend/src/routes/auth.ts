import { changePasswordSchema, loginSchema } from '@geocon/shared';
import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { requireAuth } from '../middlewares/auth.js';
import { loginRateLimit } from '../middlewares/rateLimit.js';
import { validate } from '../middlewares/validate.js';

export const authRouter = Router();

authRouter.post('/login', loginRateLimit, validate(loginSchema), authController.login);
authRouter.post('/logout', requireAuth, authController.logout);
authRouter.get('/me', requireAuth, authController.me);
authRouter.put(
  '/password',
  requireAuth,
  validate(changePasswordSchema),
  authController.changePassword,
);
