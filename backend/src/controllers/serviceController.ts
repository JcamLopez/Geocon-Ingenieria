import type { RequestHandler } from 'express';
import * as serviceService from '../services/serviceService.js';

export const listPublic: RequestHandler = async (req, res) => {
  res.json({ data: await serviceService.listActiveServices(req.query) });
};

export const list: RequestHandler = async (req, res) => {
  res.json({ data: await serviceService.listServices(req.query) });
};

export const create: RequestHandler = async (req, res) => {
  res.status(201).json({ data: await serviceService.createService(req.body) });
};

export const update: RequestHandler = async (req, res) => {
  res.json({ data: await serviceService.updateService(Number(req.params.id), req.body) });
};

export const reorder: RequestHandler = async (req, res) => {
  await serviceService.reorderServices(req.body.ids);
  res.status(204).end();
};

export const remove: RequestHandler = async (req, res) => {
  await serviceService.deleteService(Number(req.params.id));
  res.status(204).end();
};
