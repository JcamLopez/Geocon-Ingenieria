import { Router } from 'express';
import { healthController } from '../controllers/healthController.js';
import { authRouter } from './auth.js';
import { usersRouter } from './users.js';

export const router = Router();

router.get('/health', healthController);
router.use('/auth', authRouter);
router.use('/admin/users', usersRouter);
