import {
  parseVideoUrl,
  type ExternalMediaInput,
  type MediaType,
  type MediaUpdateInput,
} from '@geocon/shared';
import { prisma } from '../config/prisma.js';
import { AppError } from '../errors/AppError.js';
import {
  deleteFromCloudinary,
  uploadToCloudinary,
  type UploadedAsset,
} from './cloudinaryService.js';
import { mediaOrderBy, mediaSelect } from './mediaSelect.js';

interface UploadFile {
  buffer: Buffer;
  type: MediaType;
}

async function assertProjectExists(id: number) {
  if (!(await prisma.project.findUnique({ where: { id }, select: { id: true } }))) {
    throw new AppError(404, 'NOT_FOUND', 'Proyecto no encontrado');
  }
}

async function findMedia(projectId: number, id: number) {
  const media = await prisma.projectMedia.findFirst({ where: { id, projectId } });
  if (!media) throw new AppError(404, 'NOT_FOUND', 'Medio no encontrado');
  return media;
}

/** Posición al final y portada si el proyecto aún no tiene (solo una por proyecto). */
async function nextPosition(projectId: number) {
  const [last, cover] = await Promise.all([
    prisma.projectMedia.aggregate({ where: { projectId }, _max: { sortOrder: true } }),
    prisma.projectMedia.count({ where: { projectId, isCover: true } }),
  ]);
  return { sortOrder: (last._max.sortOrder ?? -1) + 1, hasCover: cover > 0 };
}

const videoThumbnail = (url: string) => url.replace(/\.[^./]+$/, '.jpg');

export async function uploadMedia(projectId: number, files: UploadFile[]) {
  await assertProjectExists(projectId);

  const results = await Promise.allSettled(
    files.map((file) => uploadToCloudinary(file.buffer, file.type, `projects/${projectId}`)),
  );
  const uploaded = results.flatMap((result) =>
    result.status === 'fulfilled' ? [result.value] : [],
  );
  const failure = results.find((result) => result.status === 'rejected');

  // Todo o nada: lo ya subido no puede quedar huérfano en Cloudinary.
  const discard = (assets: { asset: UploadedAsset; type: MediaType }[]) =>
    Promise.allSettled(assets.map(({ asset, type }) => deleteFromCloudinary(asset.publicId, type)));

  if (failure) {
    await discard(
      results.flatMap((result, i) =>
        result.status === 'fulfilled' ? [{ asset: result.value, type: files[i]!.type }] : [],
      ),
    );
    throw failure.reason;
  }

  try {
    const { sortOrder, hasCover } = await nextPosition(projectId);
    return await prisma.$transaction(
      uploaded.map((asset, i) => {
        const type = files[i]!.type;
        return prisma.projectMedia.create({
          data: {
            projectId,
            type,
            source: 'CLOUDINARY',
            ...asset,
            thumbnailUrl: type === 'VIDEO' ? videoThumbnail(asset.url) : null,
            sortOrder: sortOrder + i,
            isCover: !hasCover && i === 0,
          },
          select: mediaSelect,
        });
      }),
    );
  } catch (error) {
    await discard(uploaded.map((asset, i) => ({ asset, type: files[i]!.type })));
    throw error;
  }
}

export async function addExternalMedia(projectId: number, { url }: ExternalMediaInput) {
  await assertProjectExists(projectId);
  const video = parseVideoUrl(url)!; // ya lo validó externalMediaSchema
  const { sortOrder, hasCover } = await nextPosition(projectId);
  return prisma.projectMedia.create({
    data: {
      projectId,
      type: 'VIDEO',
      source: 'EXTERNAL',
      url: video.embedUrl,
      thumbnailUrl: video.thumbnailUrl,
      sortOrder,
      isCover: !hasCover,
    },
    select: mediaSelect,
  });
}

export async function updateMedia(projectId: number, id: number, input: MediaUpdateInput) {
  await findMedia(projectId, id);
  const { isCover, ...text } = input;
  const update = prisma.projectMedia.update({
    where: { id },
    data: { ...text, ...(isCover && { isCover }) },
    select: mediaSelect,
  });
  if (!isCover) return update;

  const [, media] = await prisma.$transaction([
    prisma.projectMedia.updateMany({
      where: { projectId, id: { not: id } },
      data: { isCover: false },
    }),
    update,
  ]);
  return media;
}

/** Todo o nada: los ids deben ser exactamente los medios del proyecto. */
export async function reorderMedia(projectId: number, ids: number[]) {
  const current = await prisma.projectMedia.findMany({
    where: { projectId },
    select: { id: true },
  });
  if (current.length !== ids.length || !current.every(({ id }) => ids.includes(id))) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Datos inválidos', [
      { path: 'ids', message: 'Debes enviar todos los medios del proyecto' },
    ]);
  }
  await prisma.$transaction(
    ids.map((id, sortOrder) => prisma.projectMedia.update({ where: { id }, data: { sortOrder } })),
  );
}

/** Primero Cloudinary y luego la BD. Si era la portada, la toma el primer medio restante. */
export async function deleteMedia(projectId: number, id: number) {
  const media = await findMedia(projectId, id);
  const project = await prisma.project.findUniqueOrThrow({
    where: { id: projectId },
    select: { isPublished: true, _count: { select: { media: true } } },
  });
  if (project.isPublished && project._count.media === 1) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Este proyecto está publicado y es su único medio. Pásalo a borrador o sube otro medio antes de eliminarlo',
    );
  }
  if (media.publicId) await deleteFromCloudinary(media.publicId, media.type);
  await prisma.projectMedia.delete({ where: { id } });

  if (media.isCover) {
    const next = await prisma.projectMedia.findFirst({
      where: { projectId },
      orderBy: mediaOrderBy,
      select: { id: true },
    });
    if (next) await prisma.projectMedia.update({ where: { id: next.id }, data: { isCover: true } });
  }
}
