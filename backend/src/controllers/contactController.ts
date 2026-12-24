import type { RequestHandler } from 'express';
import * as contactService from '../services/contactService.js';

export const create: RequestHandler = async (req, res) => {
  // Al bot se le responde como a cualquiera, pero no se guarda nada.
  const data = req.body.website
    ? { id: 0 }
    : await contactService.createMessage(req.body, {
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
  res.status(201).json({ data });
};
