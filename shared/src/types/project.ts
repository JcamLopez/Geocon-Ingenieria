import type { z } from 'zod';
import type {
  projectCreateSchema,
  projectFilterSchema,
  projectFlagsSchema,
  projectUpdateSchema,
  technicalSpecsSchema,
} from '../schemas/project.js';
import type { ProjectMedia } from './media.js';

export type TechnicalSpec = z.infer<typeof technicalSpecsSchema>[number];
export type ProjectCreateInput = z.infer<typeof projectCreateSchema>;
export type ProjectUpdateInput = z.infer<typeof projectUpdateSchema>;
export type ProjectFlagsInput = z.infer<typeof projectFlagsSchema>;
export type ProjectFilter = z.infer<typeof projectFilterSchema>;
/** Valores del formulario, antes de que el esquema los normalice. */
export type ProjectFormValues = z.input<typeof projectUpdateSchema>;

export interface ProjectListItem {
  id: number;
  title: string;
  slug: string;
  /** Extracto de la descripción para listados y SEO */
  excerpt: string;
  client: string | null;
  location: string;
  /** AAAA-MM */
  startDate: string;
  isOngoing: boolean;
  /** AAAA-MM; null si está en ejecución */
  endDate: string | null;
  isPublished: boolean;
  isFeatured: boolean;
  category: { id: number; name: string; slug: string };
  cover: ProjectMedia | null;
}

export interface Project extends ProjectListItem {
  categoryId: number;
  description: string;
  technicalSpecs: TechnicalSpec[];
  media: ProjectMedia[];
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
