import type { UserCreateInput } from '@geocon/shared';
import { prisma } from '../config/prisma.js';
import { AppError } from '../errors/AppError.js';
import { hashPassword } from './passwordService.js';
import { userSelect } from './userSelect.js';

export function listUsers() {
  return prisma.user.findMany({ select: userSelect, orderBy: { id: 'asc' } });
}

/** El correo duplicado lo traduce errorHandler (P2002 → 409). */
export async function createAdmin({ name, email, password }: UserCreateInput) {
  return prisma.user.create({
    data: { name, email, passwordHash: await hashPassword(password), role: 'ADMIN' },
    select: userSelect,
  });
}

/** El SUPER_ADMIN no se puede modificar desde la gestión de usuarios. */
async function assertEditable(id: number) {
  const target = await prisma.user.findUnique({ where: { id }, select: { role: true } });
  if (!target) throw new AppError(404, 'NOT_FOUND', 'Usuario no encontrado');
  if (target.role === 'SUPER_ADMIN') {
    throw new AppError(403, 'FORBIDDEN', 'El superadministrador no se puede modificar');
  }
}

export async function setUserStatus(id: number, isActive: boolean) {
  await assertEditable(id);
  return prisma.user.update({ where: { id }, data: { isActive }, select: userSelect });
}

export async function resetPassword(id: number, newPassword: string) {
  await assertEditable(id);
  await prisma.user.update({
    where: { id },
    data: { passwordHash: await hashPassword(newPassword), passwordChangedAt: new Date() },
  });
}
