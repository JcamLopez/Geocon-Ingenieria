import type { z } from 'zod';
import type {
  externalMediaSchema,
  mediaSourceSchema,
  mediaTypeSchema,
  mediaUpdateSchema,
} from '../schemas/media.js';

export type MediaType = z.infer<typeof mediaTypeSchema>;
export type MediaSource = z.infer<typeof mediaSourceSchema>;
export type ExternalMediaInput = z.infer<typeof externalMediaSchema>;
export type MediaUpdateInput = z.infer<typeof mediaUpdateSchema>;

export interface ProjectMedia {
  id: number;
  type: MediaType;
  source: MediaSource;
  /** Archivo en Cloudinary o URL para incrustar (videos externos) */
  url: string;
  thumbnailUrl: string | null;
  width: number | null;
  height: number | null;
  durationSec: number | null;
  altText: string | null;
  caption: string | null;
  isCover: boolean;
  sortOrder: number;
}
