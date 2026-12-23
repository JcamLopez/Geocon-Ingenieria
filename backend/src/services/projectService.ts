import {
  technicalSpecsSchema,
  type ProjectCreateInput,
  type ProjectFilter,
  type ProjectFlagsInput,
  type ProjectUpdateInput,
} from '@geocon/shared';
import type { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { AppError } from '../errors/AppError.js';
import { uniqueSlug } from '../utils/slugify.js';
import { assertCategoryExists } from './categoryService.js';
import { deleteFromCloudinary } from './cloudinaryService.js';
import { mediaOrderBy, mediaSelect } from './mediaSelect.js';

const listInclude = {
  category: { select: { id: true, name: true, slug: true } },
  // La portada marcada primero; si no hay, el primer medio.
  media: {
    select: mediaSelect,
    orderBy: [{ isCover: 'desc' }, ...mediaOrderBy],
    take: 1,
  },
} satisfies Prisma.ProjectInclude;

const detailInclude = {
  category: listInclude.category,
  media: { select: mediaSelect, orderBy: mediaOrderBy },
} satisfies Prisma.ProjectInclude;

type Row = Prisma.ProjectGetPayload<{ include: typeof detailInclude }>;

const EXCERPT_LENGTH = 160;

/** Primeras palabras de la descripción, para listados y SEO. */
function excerptOf(description: string) {
  const text = description.replace(/\s+/g, ' ').trim();
  if (text.length <= EXCERPT_LENGTH) return text;
  return `${text.slice(0, EXCERPT_LENGTH).replace(/\s+\S*$/, '')}…`;
}

/** La ficha técnica se valida: un JSON dañado se descarta, no rompe la API. */
function toProject({ technicalSpecs, ...project }: Row) {
  return {
    ...project,
    excerpt: excerptOf(project.description),
    technicalSpecs: technicalSpecsSchema.catch([]).parse(technicalSpecs ?? []),
  };
}

function toListItem({
  media,
  ...project
}: Prisma.ProjectGetPayload<{ include: typeof listInclude }>) {
  const { id, title, slug, client, location, isPublished, isFeatured } = project;
  const { startDate, isOngoing, endDate } = project;
  return {
    id,
    title,
    slug,
    excerpt: excerptOf(project.description),
    client,
    location,
    startDate,
    isOngoing,
    endDate,
    isPublished,
    isFeatured,
    category: project.category,
    cover: media[0] ?? null,
  };
}

async function findProjects(
  { category, status, featured, search, page, limit }: ProjectFilter,
  onlyPublished: boolean,
) {
  const where: Prisma.ProjectWhereInput = {
    ...(onlyPublished ? { isPublished: true } : status && { isPublished: status === 'published' }),
    ...(featured !== undefined && { isFeatured: featured }),
    ...(search && { title: { contains: search } }),
    // En la web pública, desactivar una categoría también oculta sus proyectos.
    category: { slug: category || undefined, ...(onlyPublished && { isActive: true }) },
  };
  const [total, projects] = await prisma.$transaction([
    prisma.project.count({ where }),
    prisma.project.findMany({
      where,
      include: listInclude,
      orderBy: { id: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);
  return {
    data: projects.map(toListItem),
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export const listPublishedProjects = (filter: ProjectFilter) => findProjects(filter, true);

export const listProjects = (filter: ProjectFilter) => findProjects(filter, false);

export async function getPublishedProject(slug: string) {
  const project = await prisma.project.findFirst({
    where: { slug, isPublished: true, category: { isActive: true } },
    include: detailInclude,
  });
  if (!project) throw new AppError(404, 'NOT_FOUND', 'Proyecto no encontrado');
  return toProject(project);
}

export async function getProject(id: number) {
  const project = await prisma.project.findUnique({ where: { id }, include: detailInclude });
  if (!project) throw new AppError(404, 'NOT_FOUND', 'Proyecto no encontrado');
  return toProject(project);
}

const NO_MEDIA_MESSAGE = 'Agrega al menos una foto o video antes de publicar';

/** Un proyecto solo se publica si tiene al menos un medio. */
async function assertHasMedia(id: number | undefined) {
  const count =
    id === undefined ? 0 : await prisma.projectMedia.count({ where: { projectId: id } });
  if (count === 0) {
    throw new AppError(400, 'VALIDATION_ERROR', NO_MEDIA_MESSAGE, [
      { path: 'isPublished', message: NO_MEDIA_MESSAGE },
    ]);
  }
}

/** El slug se genera al crear y nunca cambia, para no romper enlaces compartidos. */
export async function createProject(input: ProjectCreateInput) {
  await assertCategoryExists(input.categoryId);
  if (input.isPublished) await assertHasMedia(undefined);
  const slug = await uniqueSlug(input.title, (slug) =>
    prisma.project.findUnique({ where: { slug }, select: { id: true } }),
  );
  const project = await prisma.project.create({
    data: { ...input, slug },
    include: detailInclude,
  });
  return toProject(project);
}

export async function updateProject(id: number, input: ProjectUpdateInput) {
  const current = await prisma.project.findUnique({ where: { id }, select: { categoryId: true } });
  if (!current) throw new AppError(404, 'NOT_FOUND', 'Proyecto no encontrado');
  if (input.categoryId !== current.categoryId) await assertCategoryExists(input.categoryId);
  if (input.isPublished) await assertHasMedia(id);

  const project = await prisma.project.update({
    where: { id },
    data: input,
    include: detailInclude,
  });
  return toProject(project);
}

export async function updateProjectFlags(id: number, flags: ProjectFlagsInput) {
  if (flags.isPublished) {
    if (!(await prisma.project.findUnique({ where: { id }, select: { id: true } }))) {
      throw new AppError(404, 'NOT_FOUND', 'Proyecto no encontrado');
    }
    await assertHasMedia(id);
  }
  const project = await prisma.project.update({ where: { id }, data: flags, include: listInclude });
  return toListItem(project);
}
/** Primero Cloudinary y luego la BD: si falla la nube, el proyecto sigue intacto y se reintenta. */
export async function deleteProject(id: number) {
  const media = await prisma.projectMedia.findMany({
    where: { projectId: id, publicId: { not: null } },
    select: { publicId: true, type: true },
  });
  for (const { publicId, type } of media) await deleteFromCloudinary(publicId!, type);
  await prisma.project.delete({ where: { id } });
}
