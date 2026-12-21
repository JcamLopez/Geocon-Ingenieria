import { Router } from 'express';
import { healthController } from '../controllers/healthController.js';

export const router = Router();

router.get('/health', healthController);
