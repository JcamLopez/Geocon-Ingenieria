import type { Role } from '@geocon/shared';
import { prisma } from '../src/config/prisma.js';
import { SESSION_COOKIE } from '../src/middlewares/auth.js';
import { signSession } from '../src/services/authService.js';
import { hashPassword } from '../src/services/passwordService.js';

export const PASSWORD = 'clave-de-prueba-123';

export async function createUser(email: string, role: Role = 'ADMIN') {
  return prisma.user.create({
    data: { email, role, name: 'Prueba', passwordHash: await hashPassword(PASSWORD) },
  });
}

/** Sesión sin pasar por /login (evita gastar el rate limit). */
export function sessionCookie(user: { id: number; passwordChangedAt: Date | null }) {
  return `${SESSION_COOKIE}=${signSession(user).token}`;
}
