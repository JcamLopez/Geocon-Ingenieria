import type { Role } from '@geocon/shared';
import type { RequestHandler } from 'express';
import { AppError } from '../errors/AppError.js';
import { authenticate } from '../services/authService.js';

export const SESSION_COOKIE = 'geocon_session';

export const requireAuth: RequestHandler = async (req, _res, next) => {
  req.user = await authenticate(req.cookies[SESSION_COOKIE]);
  next();
};

/** Va siempre después de requireAuth. */
export const requireRole =
  (role: Role): RequestHandler =>
  (req, _res, next) => {
    if (req.user?.role !== role) {
      throw new AppError(403, 'FORBIDDEN', 'No tienes permiso para esta acción');
    }
    next();
  };
