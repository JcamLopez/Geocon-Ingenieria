import type { z } from 'zod';
import type { changePasswordSchema, loginSchema, updateProfileSchema } from '../schemas/auth.js';

export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
