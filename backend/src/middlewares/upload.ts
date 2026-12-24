import {
  IMAGE_MIME_TYPES,
  MAX_FILES_PER_UPLOAD,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  VIDEO_MIME_TYPES,
} from '@geocon/shared';
import type { RequestHandler } from 'express';
import multer from 'multer';
import { AppError } from '../errors/AppError.js';
import { detectFileType } from '../utils/fileType.js';

const allowed: readonly string[] = [...IMAGE_MIME_TYPES, ...VIDEO_MIME_TYPES];

// Memoria, nunca disco. El límite de multer es el del video; el de imágenes se aplica abajo.
const receive = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_VIDEO_BYTES, files: MAX_FILES_PER_UPLOAD },
  fileFilter: (_req, file, cb) =>
    allowed.includes(file.mimetype)
      ? cb(null, true)
      : cb(new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Tipo de archivo no permitido')),
}).array('files');

/** Con el archivo ya en memoria: tipo real, tamaño por tipo y un solo video. */
const checkFiles: RequestHandler = (req, _res, next) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  if (!files.length) throw new AppError(400, 'VALIDATION_ERROR', 'Selecciona al menos un archivo');

  let videos = 0;
  for (const file of files) {
    const detected = detectFileType(file.buffer);
    if (!detected || !allowed.includes(detected.mime)) {
      throw new AppError(
        415,
        'UNSUPPORTED_MEDIA_TYPE',
        `«${file.originalname}» no es una imagen o video permitido`,
      );
    }
    if (detected.type === 'IMAGE' && file.size > MAX_IMAGE_BYTES) {
      throw new AppError(413, 'FILE_TOO_LARGE', `«${file.originalname}» supera los 10 MB`);
    }
    if (detected.type === 'VIDEO') videos++;
    file.mimetype = detected.mime;
  }
  if (videos > 1) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Solo puedes subir un video por envío');
  }
  next();
};

export const uploadMedia: RequestHandler[] = [receive, checkFiles];
