import { z } from 'zod';
import { optionalText } from './common.js';

/** Ficha técnica del proyecto (Project.technicalSpecs). */
export const technicalSpecsSchema = z
  .array(
    z.object({
      label: z.string().trim().min(1, 'Ingresa la etiqueta').max(100),
      value: z.string().trim().min(1, 'Ingresa el valor').max(300),
    }),
  )
  .max(30, 'Máximo 30 filas');

/** Mes y año `AAAA-MM` (campo month del navegador). */
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Selecciona mes y año');

const projectFields = z.object({
  title: z.string().trim().min(1, 'Ingresa el título').max(200),
  categoryId: z
    .number({ error: 'Selecciona una categoría' })
    .int()
    .positive('Selecciona una categoría'),
  description: z.string().trim().min(1, 'Ingresa la descripción').max(20000),
  client: optionalText(150),
  location: z.string().trim().min(1, 'Ingresa la ubicación').max(150),
  startDate: month,
  isOngoing: z.boolean(),
  /** Vacío u omitido se guarda como null. */
  endDate: z
    .union([z.literal(''), month])
    .nullish()
    .transform((value) => value || null),
  technicalSpecs: technicalSpecsSchema.default([]),
  isPublished: z.boolean(),
  isFeatured: z.boolean(),
});

/** En ejecución: sin fecha de fin (se descarta). Si no: es obligatoria y no anterior al inicio. */
const withDateRule = <T extends z.ZodType<z.output<typeof projectFields>>>(schema: T) =>
  schema
    .superRefine((data, ctx) => {
      if (data.isOngoing) return;
      if (data.endDate === null) {
        ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'Selecciona la fecha de fin' });
      } else if (data.endDate < data.startDate) {
        ctx.addIssue({
          code: 'custom',
          path: ['endDate'],
          message: 'La fecha de fin no puede ser anterior a la de inicio',
        });
      }
    })
    .transform((data) => ({ ...data, endDate: data.isOngoing ? null : data.endDate }));

export const projectCreateSchema = withDateRule(
  projectFields.extend({
    isPublished: z.boolean().default(false),
    isFeatured: z.boolean().default(false),
  }),
);

/** PUT reemplaza: los estados son obligatorios para no publicar por omisión. */
export const projectUpdateSchema = withDateRule(projectFields);

/** PATCH: acciones rápidas del listado. */
export const projectFlagsSchema = z
  .object({ isPublished: z.boolean(), isFeatured: z.boolean() })
  .partial()
  .refine((flags) => Object.keys(flags).length > 0, 'Indica qué cambiar');

export const projectFilterSchema = z.object({
  /** slug de la categoría */
  category: z.string().trim().max(120).optional(),
  status: z.enum(['published', 'draft']).optional(),
  featured: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  /** Busca en el título */
  search: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

/** La web pública no filtra por estado: solo ve publicados. */
export const publicProjectFilterSchema = projectFilterSchema.pick({
  category: true,
  featured: true,
  search: true,
  page: true,
  limit: true,
});

export const slugParamSchema = z.object({ slug: z.string().trim().min(1).max(191) });
