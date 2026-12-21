import type { RequestHandler } from 'express';
import * as userService from '../services/userService.js';

export const list: RequestHandler = async (_req, res) => {
  res.json({ data: await userService.listUsers() });
};

export const create: RequestHandler = async (req, res) => {
  res.status(201).json({ data: await userService.createAdmin(req.body) });
};

export const setStatus: RequestHandler = async (req, res) => {
  const user = await userService.setUserStatus(Number(req.params.id), req.body.isActive);
  res.json({ data: user });
};

export const resetPassword: RequestHandler = async (req, res) => {
  await userService.resetPassword(Number(req.params.id), req.body.newPassword);
  res.status(204).end();
};
