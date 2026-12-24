import type { MessageFilter, MessageStatus } from '@geocon/shared';
import type { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { AppError } from '../errors/AppError.js';

/** La IP y el navegador del visitante no salen por la API. */
const omit = { ipAddress: true, userAgent: true } satisfies Prisma.ContactMessageOmit;

export async function listMessages({ status, search, page, limit }: MessageFilter) {
  const where: Prisma.ContactMessageWhereInput = {
    status: status ?? { not: 'ARCHIVED' },
    ...(search && { OR: [{ name: { contains: search } }, { email: { contains: search } }] }),
  };
  const [total, data] = await prisma.$transaction([
    prisma.contactMessage.count({ where }),
    prisma.contactMessage.findMany({
      where,
      omit,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);
  return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

async function findMessage(id: number) {
  const message = await prisma.contactMessage.findUnique({ where: { id }, omit });
  if (!message) throw new AppError(404, 'NOT_FOUND', 'Mensaje no encontrado');
  return message;
}

/** Abrir un mensaje sin leer lo marca como leído. */
export async function openMessage(id: number) {
  const message = await findMessage(id);
  if (message.status !== 'NEW') return message;
  return prisma.contactMessage.update({
    where: { id },
    data: { status: 'READ', readAt: new Date() },
    omit,
  });
}

export async function setMessageStatus(id: number, status: MessageStatus) {
  const { readAt } = await findMessage(id);
  return prisma.contactMessage.update({
    where: { id },
    data: { status, readAt: status === 'NEW' ? null : (readAt ?? new Date()) },
    omit,
  });
}

/** El id inexistente lo traduce errorHandler (P2025 → 404). */
export async function deleteMessage(id: number) {
  await prisma.contactMessage.delete({ where: { id } });
}
