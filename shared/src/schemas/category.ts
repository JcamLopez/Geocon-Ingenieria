import { z } from 'zod';

const name = z.string().trim().min(1, 'Ingresa el nombre').max(100);

export const categoryCreateSchema = z.object({ name, isActive: z.boolean().default(true) });

/** PUT reemplaza: `isActive` es obligatorio para no reactivar por omisión. */
export const categoryUpdateSchema = z.object({ name, isActive: z.boolean() });
