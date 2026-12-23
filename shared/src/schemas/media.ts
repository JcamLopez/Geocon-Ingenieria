import { z } from 'zod';

export const mediaTypeSchema = z.enum(['IMAGE', 'VIDEO']);
export const mediaSourceSchema = z.enum(['CLOUDINARY', 'EXTERNAL']);

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
export const MAX_FILES_PER_UPLOAD = 10;
export const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const VIDEO_MIME_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'] as const;

const YOUTUBE_URL =
  /^https?:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})(?:[?&#/]|$)/i;
const VIMEO_URL =
  /^https?:\/\/(?:(?:www\.)?vimeo\.com\/|player\.vimeo\.com\/video\/)(\d+)(?:[?#/]|$)/i;

/** Reconoce enlaces de YouTube o Vimeo y devuelve la URL para incrustar el video. */
export function parseVideoUrl(raw: string) {
  const url = raw.trim();

  const youtubeId = YOUTUBE_URL.exec(url)?.[1];
  if (youtubeId) {
    return {
      embedUrl: `https://www.youtube.com/embed/${youtubeId}`,
      thumbnailUrl: `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`,
    };
  }

  const vimeoId = VIMEO_URL.exec(url)?.[1];
  if (vimeoId) return { embedUrl: `https://player.vimeo.com/video/${vimeoId}`, thumbnailUrl: null };
  return null;
}

export const externalMediaSchema = z.object({
  url: z
    .string()
    .trim()
    .max(500)
    .refine((url) => parseVideoUrl(url) !== null, 'Ingresa una URL válida de YouTube o Vimeo'),
});

const caption = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .transform((value) => value || null)
    .optional();

/** PATCH parcial: lo omitido no cambia. Solo se puede marcar la portada, no quitarla. */
export const mediaUpdateSchema = z.object({
  altText: caption(200),
  caption: caption(300),
  isCover: z.literal(true).optional(),
});

export const mediaParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  mediaId: z.coerce.number().int().positive(),
});
