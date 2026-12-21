import { z } from 'zod';

export const priceTypeSchema = z.enum(['FIXED', 'FROM', 'QUOTE']);

/** Texto opcional: vacío u omitido se guarda como null. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .nullish()
    .transform((value) => value || null);

const serviceFields = z.object({
  name: z.string().trim().min(1, 'Ingresa el nombre').max(200),
  categoryId: z
    .number({ error: 'Selecciona una categoría' })
    .int()
    .positive('Selecciona una categoría'),
  description: optionalText(5000),
  standard: optionalText(120),
  unit: optionalText(60),
  priceType: priceTypeSchema,
  price: z
    .number({ error: 'Ingresa un valor numérico' })
    .positive('El valor debe ser mayor que cero')
    .max(9_999_999_999, 'Valor demasiado grande')
    .multipleOf(0.01, 'Máximo 2 decimales')
    .nullish()
    .transform((value) => value ?? null),
  notes: optionalText(300),
  isActive: z.boolean(),
});

/** FIXED y FROM exigen precio; en QUOTE se descarta. */
const withPriceRule = <T extends z.ZodType<z.output<typeof serviceFields>>>(schema: T) =>
  schema
    .superRefine((data, ctx) => {
      if (data.priceType !== 'QUOTE' && data.price === null) {
        ctx.addIssue({ code: 'custom', path: ['price'], message: 'Ingresa el valor' });
      }
    })
    .transform((data) => ({ ...data, price: data.priceType === 'QUOTE' ? null : data.price }));

export const serviceCreateSchema = withPriceRule(
  serviceFields.extend({ isActive: z.boolean().default(true) }),
);

/** PUT reemplaza: `isActive` es obligatorio para no reactivar por omisión. */
export const serviceUpdateSchema = withPriceRule(serviceFields);

export const serviceFilterSchema = z.object({
  /** slug de la categoría */
  category: z.string().trim().max(120).optional(),
  search: z.string().trim().max(200).optional(),
});
