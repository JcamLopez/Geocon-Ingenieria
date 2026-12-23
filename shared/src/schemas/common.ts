import { z } from 'zod';

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Correo inválido').max(191));

// bcrypt ignora lo que pase de 72 bytes.
const utf8Length = (value: string) => encodeURIComponent(value).replace(/%../g, '_').length;

/** Contraseña nueva (al crear, cambiar o restablecer). */
export const passwordSchema = z
  .string()
  .min(8, 'Mínimo 8 caracteres')
  .refine((value) => utf8Length(value) <= 72, 'Contraseña demasiado larga');

export const idParamSchema = z.object({ id: z.coerce.number().int().positive() });

/** Nuevo orden manual: la posición de cada id es su `sortOrder`. */
export const orderSchema = z.object({
  ids: z
    .array(z.number().int().positive())
    .min(1)
    .max(500)
    .refine((ids) => new Set(ids).size === ids.length, 'Hay elementos repetidos'),
});

/** Texto opcional: vacío u omitido se guarda como null. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .nullish()
    .transform((value) => value || null);
