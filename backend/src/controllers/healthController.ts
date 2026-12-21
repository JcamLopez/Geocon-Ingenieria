import type { RequestHandler } from 'express';
import { getHealth } from '../services/healthService.js';

export const healthController: RequestHandler = async (_req, res) => {
  res.json({ data: await getHealth() });
};
