import type { Prisma } from '@prisma/client';

/** Campos públicos de un usuario: nunca incluye passwordHash. */
export const userSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
} satisfies Prisma.UserSelect;
