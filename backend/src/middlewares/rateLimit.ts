import { MemoryStore, rateLimit, type Store } from 'express-rate-limit';
import { AppError } from '../errors/AppError.js';

const limiter = (limit: number, message: string, store?: Store) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    store,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new AppError(429, 'TOO_MANY_REQUESTS', message)),
  });

export const loginRateLimit = limiter(10, 'Demasiados intentos. Espera 15 minutos.');

/** Exportado para que las pruebas puedan reiniciar el contador. */
export const contactStore = new MemoryStore();

export const contactRateLimit = limiter(
  5,
  'Has enviado demasiados mensajes. Espera 15 minutos.',
  contactStore,
);
