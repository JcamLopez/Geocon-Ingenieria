import type { MessageFilter } from '@geocon/shared';
import type { RequestHandler } from 'express';
import * as messageService from '../services/messageService.js';

export const list: RequestHandler = async (req, res) => {
  res.json(await messageService.listMessages(req.query as unknown as MessageFilter));
};

export const get: RequestHandler = async (req, res) => {
  res.json({ data: await messageService.openMessage(Number(req.params.id)) });
};

export const update: RequestHandler = async (req, res) => {
  res.json({
    data: await messageService.setMessageStatus(Number(req.params.id), req.body.status),
  });
};

export const remove: RequestHandler = async (req, res) => {
  await messageService.deleteMessage(Number(req.params.id));
  res.status(204).end();
};
