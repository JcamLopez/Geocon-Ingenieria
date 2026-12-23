import { z } from 'zod';
import { emailSchema, passwordSchema } from './common.js';

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Ingresa tu contraseña').max(200),
});

/** `currentPassword` solo es obligatoria al cambiar el correo: lo comprueba el servicio. */
export const updateProfileSchema = z.object({
  name: z.string().trim().min(1, 'Ingresa el nombre').max(120),
  email: emailSchema,
  currentPassword: z.string().max(200).optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Ingresa tu contraseña actual').max(200),
    newPassword: passwordSchema,
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    path: ['newPassword'],
    message: 'La nueva contraseña debe ser distinta de la actual',
  });
