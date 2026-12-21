import type { z } from 'zod';
import type { categoryCreateSchema, categoryUpdateSchema } from '../schemas/category.js';
import type { orderSchema } from '../schemas/common.js';

export type CategoryCreateInput = z.infer<typeof categoryCreateSchema>;
export type CategoryUpdateInput = z.infer<typeof categoryUpdateSchema>;
export type OrderInput = z.infer<typeof orderSchema>;

export interface Category {
  id: number;
  name: string;
  slug: string;
  sortOrder: number;
  isActive: boolean;
}

/** En el panel: con el uso, que determina si se puede eliminar. */
export interface AdminCategory extends Category {
  serviceCount: number;
  projectCount: number;
}
