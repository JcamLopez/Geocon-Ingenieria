import { z } from 'zod';
import { emailSchema, passwordSchema } from './common.js';

export const roleSchema = z.enum(['SUPER_ADMIN', 'ADMIN']);

/** Sin `role`: desde la API solo se crean usuarios ADMIN. */
export const userCreateSchema = z.object({
  name: z.string().trim().min(1, 'Ingresa el nombre').max(120),
  email: emailSchema,
  password: passwordSchema,
});

export const userResetPasswordSchema = z.object({ newPassword: passwordSchema });

export const userStatusSchema = z.object({ isActive: z.boolean() });
