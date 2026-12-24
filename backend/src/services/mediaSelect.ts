import type { Prisma } from '@prisma/client';

/** Campos públicos de un medio: nunca incluye publicId. */
export const mediaSelect = {
  id: true,
  type: true,
  source: true,
  url: true,
  thumbnailUrl: true,
  width: true,
  height: true,
  durationSec: true,
  altText: true,
  caption: true,
  isCover: true,
  sortOrder: true,
} satisfies Prisma.ProjectMediaSelect;

export const mediaOrderBy: Prisma.ProjectMediaOrderByWithRelationInput[] = [
  { sortOrder: 'asc' },
  { id: 'asc' },
];
