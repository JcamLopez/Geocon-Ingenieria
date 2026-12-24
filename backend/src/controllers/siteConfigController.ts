import type { RequestHandler } from 'express';
import * as siteConfigService from '../services/siteConfigService.js';

export const getPublic: RequestHandler = async (_req, res) => {
  res.json({ data: await siteConfigService.getPublicSiteConfig() });
};

export const get: RequestHandler = async (_req, res) => {
  res.json({ data: await siteConfigService.getSiteConfig() });
};

export const update: RequestHandler = async (req, res) => {
  res.json({ data: await siteConfigService.updateSiteConfig(req.body) });
};
