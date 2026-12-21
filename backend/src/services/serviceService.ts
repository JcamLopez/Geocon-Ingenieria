import type { ServiceCreateInput, ServiceFilter, ServiceUpdateInput } from '@geocon/shared';
import type { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { AppError } from '../errors/AppError.js';
import { uniqueSlug } from '../utils/slugify.js';

const include = {
  category: { select: { id: true, name: true, slug: true } },
} satisfies Prisma.ServicePriceInclude;

type ServiceRow = Prisma.ServicePriceGetPayload<{ include: typeof include }>;

function toService({ price, ...service }: ServiceRow) {
  return { ...service, price: price === null ? null : price.toNumber() };
}

async function findServices({ category, search }: ServiceFilter, onlyActive: boolean) {
  const services = await prisma.servicePrice.findMany({
    where: {
      // En la web pública, desactivar una categoría también oculta sus servicios.
      ...(onlyActive && { isActive: true }),
      category: { slug: category || undefined, ...(onlyActive && { isActive: true }) },
      ...(search && {
        OR: [
          { name: { contains: search } },
          { standard: { contains: search } },
          { description: { contains: search } },
        ],
      }),
    },
    include,
    orderBy: [
      { category: { sortOrder: 'asc' } },
      { categoryId: 'asc' },
      { sortOrder: 'asc' },
      { id: 'asc' },
    ],
  });
  return services.map(toService);
}

export const listActiveServices = (filter: ServiceFilter) => findServices(filter, true);

export const listServices = (filter: ServiceFilter) => findServices(filter, false);

async function assertCategoryExists(id: number) {
  if (!(await prisma.category.findUnique({ where: { id }, select: { id: true } }))) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Datos inválidos', [
      { path: 'categoryId', message: 'La categoría no existe' },
    ]);
  }
}

/** Posición al final de la categoría. */
async function nextSortOrder(categoryId: number) {
  const last = await prisma.servicePrice.aggregate({
    where: { categoryId },
    _max: { sortOrder: true },
  });
  return (last._max.sortOrder ?? -1) + 1;
}

export async function createService(input: ServiceCreateInput) {
  await assertCategoryExists(input.categoryId);
  const slug = await uniqueSlug(input.name, (slug) =>
    prisma.servicePrice.findUnique({ where: { slug }, select: { id: true } }),
  );
  const sortOrder = await nextSortOrder(input.categoryId);
  return toService(
    await prisma.servicePrice.create({ data: { ...input, slug, sortOrder }, include }),
  );
}

export async function updateService(id: number, input: ServiceUpdateInput) {
  const current = await prisma.servicePrice.findUnique({
    where: { id },
    select: { categoryId: true },
  });
  if (!current) throw new AppError(404, 'NOT_FOUND', 'Servicio no encontrado');

  let sortOrder: number | undefined;
  if (input.categoryId !== current.categoryId) {
    await assertCategoryExists(input.categoryId);
    sortOrder = await nextSortOrder(input.categoryId);
  }
  return toService(
    await prisma.servicePrice.update({ where: { id }, data: { ...input, sortOrder }, include }),
  );
}

/** Todo o nada: un id inexistente (P2025 → 404) revierte el cambio completo. */
export async function reorderServices(ids: number[]) {
  await prisma.$transaction(
    ids.map((id, sortOrder) => prisma.servicePrice.update({ where: { id }, data: { sortOrder } })),
  );
}

/** El id inexistente lo traduce errorHandler (P2025 → 404). */
export async function deleteService(id: number) {
  await prisma.servicePrice.delete({ where: { id } });
}
