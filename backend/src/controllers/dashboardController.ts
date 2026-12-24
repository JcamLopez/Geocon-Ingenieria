import type { RequestHandler } from 'express';
import * as dashboardService from '../services/dashboardService.js';

export const getSummary: RequestHandler = async (_req, res) => {
  res.json({ data: await dashboardService.getSummary() });
};
