import type { RequestHandler } from 'express';
import type { z } from 'zod';
import { AppError } from '../errors/AppError.js';

export const validate =
  (schema: z.ZodType, source: 'body' | 'params' | 'query' = 'body'): RequestHandler =>
  (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map(({ path, message }) => ({
        path: path.join('.'),
        message,
      }));
      throw new AppError(400, 'VALIDATION_ERROR', 'Datos inválidos', details);
    }
    // En Express 5 `req.query` es un getter: no admite asignación directa.
    Object.defineProperty(req, source, { value: result.data, configurable: true });
    next();
  };
