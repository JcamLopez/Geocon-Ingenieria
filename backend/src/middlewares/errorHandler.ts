import { Prisma } from '@prisma/client';
import type { ErrorRequestHandler } from 'express';
import multer from 'multer';
import { AppError } from '../errors/AppError.js';

const prismaErrors: Record<string, AppError> = {
  P2002: new AppError(409, 'CONFLICT', 'Ese registro ya existe'),
  P2025: new AppError(404, 'NOT_FOUND', 'Recurso no encontrado'),
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const known =
    error instanceof Prisma.PrismaClientKnownRequestError
      ? (prismaErrors[error.code] ?? error)
      : error;

  if (known instanceof AppError) {
    const { status, code, message, details } = known;
    res.status(status).json({ error: { code, message, details } });
    return;
  }

  if (error instanceof multer.MulterError) {
    const tooLarge = error.code === 'LIMIT_FILE_SIZE';
    res.status(tooLarge ? 413 : 400).json({
      error: {
        code: tooLarge ? 'FILE_TOO_LARGE' : 'VALIDATION_ERROR',
        message: tooLarge ? 'El archivo supera el tamaño permitido' : 'Archivos inválidos',
      },
    });
    return;
  }

  // Errores de Express (JSON mal formado, cuerpo demasiado grande) traen su propio status 4xx.
  const status: unknown = error?.status;
  if (typeof status === 'number' && status >= 400 && status < 500) {
    res.status(status).json({ error: { code: 'BAD_REQUEST', message: 'Solicitud inválida' } });
    return;
  }

  console.error(error);
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Error interno' } });
};
