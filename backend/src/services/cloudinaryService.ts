import type { MediaType } from '@geocon/shared';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import { AppError } from '../errors/AppError.js';

export interface UploadedAsset {
  publicId: string;
  url: string;
  width: number | null;
  height: number | null;
  durationSec: number | null;
  bytes: number;
  format: string | null;
}

const resourceType = (type: MediaType) => (type === 'VIDEO' ? 'video' : 'image');

function configured() {
  const { CLOUDINARY_CLOUD_NAME: name, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET } = env;
  if (!name || !key || !CLOUDINARY_API_SECRET) {
    throw new AppError(
      503,
      'MEDIA_NOT_CONFIGURED',
      'El almacenamiento de medios no está configurado',
    );
  }
  cloudinary.config({
    cloud_name: name,
    api_key: key,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });
}

/** Envía el buffer por stream: nada se escribe en disco. */
export function uploadToCloudinary(
  buffer: Buffer,
  type: MediaType,
  folder: string,
): Promise<UploadedAsset> {
  configured();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `${env.CLOUDINARY_FOLDER}/${folder}`, resource_type: resourceType(type) },
      (error, result) => {
        if (error || !result) {
          console.error(error);
          reject(new AppError(502, 'UPLOAD_FAILED', 'No fue posible subir el archivo'));
          return;
        }
        resolve({
          publicId: result.public_id,
          url: result.secure_url,
          width: result.width ?? null,
          height: result.height ?? null,
          durationSec: typeof result.duration === 'number' ? result.duration : null,
          bytes: result.bytes,
          format: result.format ?? null,
        });
      },
    );
    stream.end(buffer);
  });
}

/** Un recurso que ya no existe en Cloudinary no es un error: el objetivo es que no quede. */
export async function deleteFromCloudinary(publicId: string, type: MediaType) {
  configured();
  await cloudinary.uploader.destroy(publicId, { resource_type: resourceType(type) });
}
