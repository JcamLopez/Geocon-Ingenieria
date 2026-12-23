import type { CategoryCreateInput, CategoryUpdateInput } from '@geocon/shared';
import type { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { AppError } from '../errors/AppError.js';
import { uniqueSlug } from '../utils/slugify.js';

const select = {
  id: true,
  name: true,
  slug: true,
  sortOrder: true,
  isActive: true,
} satisfies Prisma.CategorySelect;

const adminSelect = {
  ...select,
  _count: { select: { services: true, projects: true } },
} satisfies Prisma.CategorySelect;

const orderBy: Prisma.CategoryOrderByWithRelationInput[] = [{ sortOrder: 'asc' }, { id: 'asc' }];

function toAdminCategory({
  _count,
  ...category
}: Prisma.CategoryGetPayload<{ select: typeof adminSelect }>) {
  return { ...category, serviceCount: _count.services, projectCount: _count.projects };
}

export async function assertCategoryExists(id: number) {
  if (!(await prisma.category.findUnique({ where: { id }, select: { id: true } }))) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Datos inválidos', [
      { path: 'categoryId', message: 'La categoría no existe' },
    ]);
  }
}

export function listActiveCategories() {
  return prisma.category.findMany({ where: { isActive: true }, select, orderBy });
}

export async function listCategories() {
  const categories = await prisma.category.findMany({ select: adminSelect, orderBy });
  return categories.map(toAdminCategory);
}

/** El nombre duplicado lo traduce errorHandler (P2002 → 409). */
export async function createCategory(input: CategoryCreateInput) {
  const slug = await uniqueSlug(input.name, (slug) =>
    prisma.category.findUnique({ where: { slug }, select: { id: true } }),
  );
  const last = await prisma.category.aggregate({ _max: { sortOrder: true } });
  const category = await prisma.category.create({
    data: { ...input, slug, sortOrder: (last._max.sortOrder ?? -1) + 1 },
    select: adminSelect,
  });
  return toAdminCategory(category);
}

/** El slug no cambia al renombrar, para no romper enlaces compartidos. */
export async function updateCategory(id: number, data: CategoryUpdateInput) {
  return toAdminCategory(
    await prisma.category.update({ where: { id }, data, select: adminSelect }),
  );
}

/** Todo o nada: un id inexistente (P2025 → 404) revierte el cambio completo. */
export async function reorderCategories(ids: number[]) {
  await prisma.$transaction(
    ids.map((id, sortOrder) => prisma.category.update({ where: { id }, data: { sortOrder } })),
  );
}

export async function deleteCategory(id: number) {
  const category = await prisma.category.findUnique({ where: { id }, select: adminSelect });
  if (!category) throw new AppError(404, 'NOT_FOUND', 'Categoría no encontrada');
  if (category._count.services || category._count.projects) {
    throw new AppError(
      409,
      'CONFLICT',
      'La categoría tiene servicios o proyectos asociados. Muévelos o desactívala.',
    );
  }
  await prisma.category.delete({ where: { id } });
}
