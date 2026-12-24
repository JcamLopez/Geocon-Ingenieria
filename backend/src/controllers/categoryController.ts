import type { RequestHandler } from 'express';
import * as categoryService from '../services/categoryService.js';

export const listPublic: RequestHandler = async (_req, res) => {
  res.json({ data: await categoryService.listActiveCategories() });
};

export const list: RequestHandler = async (_req, res) => {
  res.json({ data: await categoryService.listCategories() });
};

export const create: RequestHandler = async (req, res) => {
  res.status(201).json({ data: await categoryService.createCategory(req.body) });
};

export const update: RequestHandler = async (req, res) => {
  res.json({ data: await categoryService.updateCategory(Number(req.params.id), req.body) });
};

export const reorder: RequestHandler = async (req, res) => {
  await categoryService.reorderCategories(req.body.ids);
  res.status(204).end();
};

export const remove: RequestHandler = async (req, res) => {
  await categoryService.deleteCategory(Number(req.params.id));
  res.status(204).end();
};
