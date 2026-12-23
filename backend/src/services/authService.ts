import type { ChangePasswordInput, LoginInput, UpdateProfileInput } from '@geocon/shared';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../errors/AppError.js';
import { hashPassword, verifyPassword } from './passwordService.js';
import { userSelect } from './userSelect.js';

// Se compara contra este hash cuando el correo no existe, para que el tiempo de respuesta no lo delate.
const dummyHash = hashPassword('usuario-inexistente');

/** `pca` (passwordChangedAt) invalida las sesiones anteriores a un cambio de contraseña. */
export function signSession(user: { id: number; passwordChangedAt: Date | null }) {
  const token = jwt.sign({ pca: user.passwordChangedAt?.getTime() ?? 0 }, env.JWT_SECRET, {
    subject: String(user.id),
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });
  const { exp } = jwt.decode(token) as { exp: number };
  return { token, expires: new Date(exp * 1000) };
}

const unauthorized = () => new AppError(401, 'UNAUTHORIZED', 'Sesión no válida');

export async function authenticate(token: unknown) {
  if (typeof token !== 'string') throw unauthorized();

  let payload: jwt.JwtPayload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] }) as jwt.JwtPayload;
  } catch {
    throw unauthorized();
  }

  const user = await prisma.user.findUnique({ where: { id: Number(payload.sub) } });
  if (!user?.isActive || payload.pca !== (user.passwordChangedAt?.getTime() ?? 0)) {
    throw unauthorized();
  }
  return { id: user.id, role: user.role };
}

export async function login({ email, password }: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email } });
  const matches = await verifyPassword(password, user?.passwordHash ?? (await dummyHash));
  if (!user?.isActive || !matches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Credenciales inválidas');
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
    select: userSelect,
  });
  return { user: updated, session: signSession(user) };
}

export function getProfile(id: number) {
  return prisma.user.findUniqueOrThrow({ where: { id }, select: userSelect });
}

/** Cambiar el correo (usuario de acceso) exige la contraseña actual. El correo duplicado → 409 (P2002). */
export async function updateProfile(
  id: number,
  { name, email, currentPassword }: UpdateProfileInput,
) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id } });
  if (email !== user.email) {
    if (!currentPassword) {
      throw new AppError(
        400,
        'PASSWORD_REQUIRED',
        'Ingresa tu contraseña actual para cambiar el correo',
      );
    }
    if (!(await verifyPassword(currentPassword, user.passwordHash))) {
      throw new AppError(400, 'INVALID_PASSWORD', 'La contraseña actual no es correcta');
    }
  }
  return prisma.user.update({ where: { id }, data: { name, email }, select: userSelect });
}

/** Devuelve una sesión nueva: las anteriores dejan de ser válidas. */
export async function changePassword(id: number, input: ChangePasswordInput) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id } });
  if (!(await verifyPassword(input.currentPassword, user.passwordHash))) {
    // 400 y no 401: la sesión sigue siendo válida.
    throw new AppError(400, 'INVALID_PASSWORD', 'La contraseña actual no es correcta');
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      passwordHash: await hashPassword(input.newPassword),
      passwordChangedAt: new Date(),
    },
  });
  return signSession(updated);
}
