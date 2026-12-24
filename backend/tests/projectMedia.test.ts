import {
  MAX_FILES_PER_UPLOAD,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  mediaSourceSchema,
  mediaTypeSchema,
} from '@geocon/shared';
import { MediaSource, MediaType } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { AppError } from '../src/errors/AppError.js';
import { deleteFromCloudinary, uploadToCloudinary } from '../src/services/cloudinaryService.js';
import { createUser, sessionCookie } from './helpers.js';

vi.mock('../src/services/cloudinaryService.js', () => ({
  uploadToCloudinary: vi.fn(),
  deleteFromCloudinary: vi.fn(),
}));

let cookie: string;
let projectId: number;
let uploads = 0;

const jpeg = (extra = 50) =>
  Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(extra)]);
const png = () =>
  Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(20)]);
const mp4 = (size = 100) =>
  Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypisom'), Buffer.alloc(size)]);

const sized = (header: Buffer, size: number) => {
  const buffer = Buffer.alloc(size);
  header.copy(buffer);
  return buffer;
};

async function clean() {
  await prisma.project.deleteMany();
  await prisma.category.deleteMany();
}

beforeAll(async () => {
  await prisma.user.deleteMany();
  cookie = sessionCookie(await createUser('medios@example.com'));
});

beforeEach(async () => {
  vi.resetAllMocks();
  uploads = 0;
  vi.mocked(uploadToCloudinary).mockImplementation(async (buffer, type, folder) => {
    const n = ++uploads;
    return {
      publicId: `geocon/${folder}/${n}`,
      url: `https://res.cloudinary.com/demo/${type === 'VIDEO' ? 'video' : 'image'}/upload/${n}.${type === 'VIDEO' ? 'mp4' : 'jpg'}`,
      width: 800,
      height: 600,
      durationSec: type === 'VIDEO' ? 12.5 : null,
      bytes: buffer.length,
      format: type === 'VIDEO' ? 'mp4' : 'jpg',
    };
  });
  await clean();
  const category = await prisma.category.create({ data: { name: 'Suelos', slug: 'suelos' } });
  projectId = (
    await prisma.project.create({
      data: {
        title: 'P',
        slug: 'p',
        categoryId: category.id,
        description: 'd',
        location: 'Florencia',
        startDate: '2026-01',
        isOngoing: true,
      },
    })
  ).id;
});

afterAll(async () => {
  await clean();
  await prisma.user.deleteMany();
  await prisma.$disconnect();
});

const url = (path = '') => `/api/admin/projects/${projectId}/media${path}`;

type File = { buffer: Buffer; name: string; type: string };
const file = (buffer: Buffer, name = 'a.jpg', type = 'image/jpeg'): File => ({
  buffer,
  name,
  type,
});

function upload(files: File[]) {
  const req = request(app).post(url()).set('Cookie', cookie);
  for (const { buffer, name, type } of files) {
    req.attach('files', buffer, { filename: name, contentType: type });
  }
  return req;
}

const addExternal = (link: string) =>
  request(app).post(url('/external')).set('Cookie', cookie).send({ url: link });

const mediaOf = () =>
  prisma.projectMedia.findMany({ where: { projectId }, orderBy: { sortOrder: 'asc' } });

describe('medios — subida', () => {
  it('los tipos coinciden con Prisma', () => {
    expect(mediaTypeSchema.options).toEqual(Object.values(MediaType));
    expect(mediaSourceSchema.options).toEqual(Object.values(MediaSource));
  });

  it('sube imágenes a Cloudinary, ordena y marca solo la primera como portada', async () => {
    const res = await upload([file(jpeg()), file(png(), 'b.png', 'image/png')]);
    expect(res.status).toBe(201);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data[0]).toMatchObject({
      type: 'IMAGE',
      source: 'CLOUDINARY',
      isCover: true,
      sortOrder: 0,
    });
    expect(res.body.data[1]).toMatchObject({ isCover: false, sortOrder: 1 });
    expect(res.body.data[0]).not.toHaveProperty('publicId');
    expect(
      vi.mocked(uploadToCloudinary).mock.calls.map(([, type, folder]) => [type, folder]),
    ).toEqual([
      ['IMAGE', `projects/${projectId}`],
      ['IMAGE', `projects/${projectId}`],
    ]);

    // Una segunda subida va al final y no cambia la portada.
    const more = await upload([file(jpeg())]);
    expect(more.body.data[0]).toMatchObject({ isCover: false, sortOrder: 2 });
    expect((await mediaOf()).filter((m) => m.isCover)).toHaveLength(1);
    expect((await mediaOf())[0]!.publicId).toBe(`geocon/projects/${projectId}/1`);
  });

  it('sube un video con miniatura derivada y un solo video por envío', async () => {
    const res = await upload([file(mp4(), 'v.mp4', 'video/mp4')]);
    expect(res.status).toBe(201);
    expect(res.body.data[0]).toMatchObject({
      type: 'VIDEO',
      durationSec: 12.5,
      thumbnailUrl: 'https://res.cloudinary.com/demo/video/upload/1.jpg',
    });

    const two = await upload([
      file(mp4(), 'a.mp4', 'video/mp4'),
      file(mp4(), 'b.mp4', 'video/mp4'),
    ]);
    expect(two.status).toBe(400);
    expect(uploads).toBe(1);
  });

  it('valida el tipo real del archivo, no el declarado', async () => {
    const fake = await upload([
      file(Buffer.from('<script>alert(1)</script>'), 'x.jpg', 'image/jpeg'),
    ]);
    expect(fake.status).toBe(415);

    const pdf = await upload([file(Buffer.from('%PDF-1.4'), 'x.pdf', 'application/pdf')]);
    expect(pdf.status).toBe(415);

    // Un archivo inválido invalida todo el envío: no se sube ninguno.
    const mixed = await upload([file(jpeg()), file(Buffer.from('texto'), 'y.jpg', 'image/jpeg')]);
    expect(mixed.status).toBe(415);
    expect(uploads).toBe(0);
  });

  it('exige al menos un archivo y limita la cantidad', async () => {
    expect((await upload([])).status).toBe(400);
    const many = await upload(Array.from({ length: MAX_FILES_PER_UPLOAD + 1 }, () => file(jpeg())));
    expect(many.status).toBe(400);
    const max = await upload(Array.from({ length: MAX_FILES_PER_UPLOAD }, () => file(jpeg())));
    expect(max.status).toBe(201);
  });

  it('limita las imágenes a 10 MB y los videos a 50 MB', async () => {
    const bigImage = sized(jpeg(0), MAX_IMAGE_BYTES + 1);
    expect((await upload([file(bigImage)])).status).toBe(413);
    expect((await upload([file(sized(jpeg(0), MAX_IMAGE_BYTES))])).status).toBe(201);

    const bigVideo = sized(mp4(0), MAX_VIDEO_BYTES + 1);
    expect((await upload([file(bigVideo, 'v.mp4', 'video/mp4')])).status).toBe(413);
    // Un video de más de 10 MB sí es válido.
    const video = sized(mp4(0), MAX_IMAGE_BYTES + 1024);
    expect((await upload([file(video, 'v.mp4', 'video/mp4')])).status).toBe(201);
  }, 30_000);

  it('un proyecto inexistente da 404 y no sube nada', async () => {
    const res = await request(app)
      .post('/api/admin/projects/99999/media')
      .set('Cookie', cookie)
      .attach('files', jpeg(), { filename: 'a.jpg', contentType: 'image/jpeg' });
    expect(res.status).toBe(404);
    expect(uploads).toBe(0);
  });

  it('si falla una subida, borra las que sí subieron y no guarda nada', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(uploadToCloudinary).mockImplementation(async (_buffer, _type, folder) => {
      if (++uploads === 2)
        throw new AppError(502, 'UPLOAD_FAILED', 'No fue posible subir el archivo');
      return {
        publicId: `geocon/${folder}/${uploads}`,
        url: 'https://res.cloudinary.com/demo/image/upload/x.jpg',
        width: null,
        height: null,
        durationSec: null,
        bytes: 1,
        format: 'jpg',
      };
    });

    const res = await upload([file(jpeg()), file(jpeg())]);
    expect(res.status).toBe(502);
    expect(await mediaOf()).toEqual([]);
    expect(vi.mocked(deleteFromCloudinary).mock.calls).toEqual([
      [`geocon/projects/${projectId}/1`, 'IMAGE'],
    ]);
  });
});

describe('medios — URL externa', () => {
  it('agrega un video de YouTube o Vimeo como URL para incrustar', async () => {
    const yt = await addExternal('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(yt.status).toBe(201);
    expect(yt.body.data).toMatchObject({
      type: 'VIDEO',
      source: 'EXTERNAL',
      url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      thumbnailUrl: 'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
      isCover: true,
    });

    const vimeo = await addExternal('https://vimeo.com/123456789');
    expect(vimeo.body.data).toMatchObject({
      url: 'https://player.vimeo.com/video/123456789',
      thumbnailUrl: null,
      isCover: false,
      sortOrder: 1,
    });
    expect(uploads).toBe(0);
  });

  it('rechaza URLs que no son de YouTube o Vimeo', async () => {
    for (const link of [
      'https://example.com/video.mp4',
      'https://evil.com/youtube.com/watch?v=dQw4w9WgXcQ',
      'javascript:alert(1)',
      'no es una url',
      '',
    ]) {
      expect((await addExternal(link)).status, link).toBe(400);
    }
    expect((await mediaOf()).length).toBe(0);
  });

  it('un proyecto inexistente da 404', async () => {
    const res = await request(app)
      .post('/api/admin/projects/99999/media/external')
      .set('Cookie', cookie)
      .send({ url: 'https://youtu.be/dQw4w9WgXcQ' });
    expect(res.status).toBe(404);
  });
});

describe('medios — portada, orden y borrado', () => {
  async function seed() {
    await upload([file(jpeg()), file(jpeg()), file(jpeg())]);
    return mediaOf();
  }

  it('cambia la portada dejando solo una y edita texto alternativo y leyenda', async () => {
    const [a, b] = await seed();
    const res = await request(app)
      .patch(url(`/${b!.id}`))
      .set('Cookie', cookie)
      .send({ isCover: true, altText: ' Sondeo 1 ', caption: '' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ isCover: true, altText: 'Sondeo 1', caption: null });
    const covers = (await mediaOf()).filter((m) => m.isCover).map((m) => m.id);
    expect(covers).toEqual([b!.id]);

    // Editar solo el texto no toca la portada.
    await request(app)
      .patch(url(`/${a!.id}`))
      .set('Cookie', cookie)
      .send({ altText: 'Otro' });
    expect((await mediaOf()).filter((m) => m.isCover).map((m) => m.id)).toEqual([b!.id]);

    for (const bad of [{ isCover: false }, { altText: 'x'.repeat(201) }]) {
      const res = await request(app)
        .patch(url(`/${a!.id}`))
        .set('Cookie', cookie)
        .send(bad);
      expect(res.status).toBe(400);
    }
  });

  it('no permite tocar medios de otro proyecto', async () => {
    const [a] = await seed();
    const other = await prisma.project.create({
      data: {
        title: 'Otro',
        slug: 'otro',
        categoryId: (await prisma.category.findFirstOrThrow()).id,
        description: 'd',
        location: 'Florencia',
        startDate: '2026-01',
        isOngoing: true,
      },
    });
    const base = `/api/admin/projects/${other.id}/media/${a!.id}`;
    expect(
      (await request(app).patch(base).set('Cookie', cookie).send({ altText: 'x' })).status,
    ).toBe(404);
    expect((await request(app).delete(base).set('Cookie', cookie)).status).toBe(404);
    expect(deleteFromCloudinary).not.toHaveBeenCalled();
    expect(await mediaOf()).toHaveLength(3);
  });

  it('reordena y rechaza listas incompletas o ajenas', async () => {
    const [a, b, c] = await seed();
    const order = (ids: number[]) =>
      request(app).put(url('/order')).set('Cookie', cookie).send({ ids });

    expect((await order([c!.id, a!.id, b!.id])).status).toBe(204);
    expect((await mediaOf()).map((m) => m.id)).toEqual([c!.id, a!.id, b!.id]);

    expect((await order([a!.id, b!.id])).status).toBe(400);
    expect((await order([a!.id, b!.id, 99999])).status).toBe(400);
    expect((await order([a!.id, a!.id, b!.id])).status).toBe(400);
    expect((await mediaOf()).map((m) => m.id)).toEqual([c!.id, a!.id, b!.id]);
  });

  it('elimina primero en Cloudinary y luego en BD; la portada pasa al primer medio', async () => {
    const [a, b, c] = await seed();
    const res = await request(app)
      .delete(url(`/${a!.id}`))
      .set('Cookie', cookie);
    expect(res.status).toBe(204);
    expect(deleteFromCloudinary).toHaveBeenCalledWith(a!.publicId, 'IMAGE');
    const rest = await mediaOf();
    expect(rest.map((m) => m.id)).toEqual([b!.id, c!.id]);
    expect(rest.map((m) => m.isCover)).toEqual([true, false]);

    expect(
      (
        await request(app)
          .delete(url(`/${a!.id}`))
          .set('Cookie', cookie)
      ).status,
    ).toBe(404);
  });

  it('eliminar un video externo no llama a Cloudinary', async () => {
    const { id } = (await addExternal('https://youtu.be/dQw4w9WgXcQ')).body.data;
    expect(
      (
        await request(app)
          .delete(url(`/${id}`))
          .set('Cookie', cookie)
      ).status,
    ).toBe(204);
    expect(deleteFromCloudinary).not.toHaveBeenCalled();
    expect(await mediaOf()).toEqual([]);
  });

  it('si Cloudinary falla al eliminar, el registro se conserva', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const [a] = await seed();
    vi.mocked(deleteFromCloudinary).mockRejectedValue(new Error('sin red'));
    expect(
      (
        await request(app)
          .delete(url(`/${a!.id}`))
          .set('Cookie', cookie)
      ).status,
    ).toBe(500);
    expect(await mediaOf()).toHaveLength(3);
  });

  it('un proyecto publicado no puede quedarse sin su último medio', async () => {
    const [a, b] = (await seed()).slice(0, 2);
    await prisma.project.update({ where: { id: projectId }, data: { isPublished: true } });
    const remove = (id: number) =>
      request(app)
        .delete(url(`/${id}`))
        .set('Cookie', cookie);

    expect((await remove(a!.id)).status).toBe(204);
    expect((await remove(b!.id)).status).toBe(204);
    const last = (await mediaOf())[0]!;

    const res = await remove(last.id);
    expect(res.status).toBe(400);
    expect(res.body.error.message).toContain('único medio');
    expect(await mediaOf()).toHaveLength(1);
    expect(deleteFromCloudinary).toHaveBeenCalledTimes(2);

    // En borrador sí se puede dejar sin medios.
    await prisma.project.update({ where: { id: projectId }, data: { isPublished: false } });
    expect((await remove(last.id)).status).toBe(204);
    expect(await mediaOf()).toEqual([]);
  });
});
