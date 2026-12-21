import type { z } from 'zod';
import type {
  roleSchema,
  userCreateSchema,
  userResetPasswordSchema,
  userStatusSchema,
} from '../schemas/user.js';

export type Role = z.infer<typeof roleSchema>;
export type UserCreateInput = z.infer<typeof userCreateSchema>;
export type UserResetPasswordInput = z.infer<typeof userResetPasswordSchema>;
export type UserStatusInput = z.infer<typeof userStatusSchema>;

/** Usuario tal como lo devuelve la API (nunca incluye el hash). */
export interface User {
  id: number;
  email: string;
  name: string;
  role: Role;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}
