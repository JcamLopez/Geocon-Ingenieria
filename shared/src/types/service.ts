import type { z } from 'zod';
import type {
  priceTypeSchema,
  serviceCreateSchema,
  serviceFilterSchema,
  serviceUpdateSchema,
} from '../schemas/service.js';

export type PriceType = z.infer<typeof priceTypeSchema>;
export type ServiceCreateInput = z.infer<typeof serviceCreateSchema>;
export type ServiceUpdateInput = z.infer<typeof serviceUpdateSchema>;
export type ServiceFilter = z.infer<typeof serviceFilterSchema>;
/** Valores del formulario, antes de que el esquema los normalice. */
export type ServiceFormValues = z.input<typeof serviceUpdateSchema>;

export interface Service {
  id: number;
  name: string;
  slug: string;
  categoryId: number;
  category: { id: number; name: string; slug: string };
  description: string | null;
  standard: string | null;
  unit: string | null;
  priceType: PriceType;
  price: number | null;
  currency: string;
  notes: string | null;
  isActive: boolean;
  sortOrder: number;
}
