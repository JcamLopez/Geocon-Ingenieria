import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { deleteFromCloudinary } from '../src/services/cloudinaryService.js';
import { createUser, sessionCookie } from './helpers.js';

vi.mock('../src/services/cloudinaryService.js', () => ({
  uploadToCloudinary: vi.fn(),
  deleteFromCloudinary: vi.fn(),
}));

let cookie: string;
let suelos: number;
let concretos: number;

async function clean() {
  await prisma.servicePrice.deleteMany();
  await prisma.project.deleteMany();
  await prisma.category.deleteMany();
}

beforeAll(async () => {
  await prisma.user.deleteMany();
  cookie = sessionCookie(await createUser('proyectos@example.com'));
});

beforeEach(async () => {
  vi.resetAllMocks();
  await clean();
  suelos = (await prisma.category.create({ data: { name: 'Suelos', slug: 'suelos' } })).id;
  concretos = (await prisma.category.create({ data: { name: 'Concretos', slug: 'concretos' } })).id;
});

afterAll(async () => {
  await clean();
  await prisma.user.deleteMany();
  await prisma.$disconnect();
});

const body = (extra: object = {}) => ({
  title: 'Estudio de suelos Torre Norte',
  categoryId: suelos,
  description: 'Descripción completa del proyecto.',
  location: 'Florencia, Caquetá',
  startDate: '2026-03',
  isOngoing: true,
  ...extra,
});

const create = (extra: object = {}) =>
  request(app).post('/api/admin/projects').set('Cookie', cookie).send(body(extra));

const addMedia = (projectId: number) =>
  prisma.projectMedia.create({
    data: { projectId, type: 'IMAGE', url: 'https://x/0.jpg' },
  });

/** Un proyecto solo se publica con al menos un medio. */
async function createPublished(extra: object = {}) {
  const res = await create(extra);
  await addMedia(res.body.data.id);
  return request(app)
    .patch(`/api/admin/projects/${res.body.data.id}`)
    .set('Cookie', cookie)
    .send({ isPublished: true })
    .then((patched) => ({
      ...patched,
      body: { data: { ...res.body.data, ...patched.body.data } },
    }));
}

const update = (id: number, extra: object = {}) =>
  request(app)
    .put(`/api/admin/projects/${id}`)
    .set('Cookie', cookie)
    .send(body({ isPublished: false, isFeatured: false, ...extra }));

const adminList = (query = '') =>
  request(app).get(`/api/admin/projects${query}`).set('Cookie', cookie);

const titles = (res: request.Response) => res.body.data.map((p: { title: string }) => p.title);

describe('proyectos — administración', () => {
  it('exige sesión en todas las rutas', async () => {
    const responses = await Promise.all([
      request(app).get('/api/admin/projects'),
      request(app).post('/api/admin/projects').send(body()),
      request(app).get('/api/admin/projects/1'),
      request(app).put('/api/admin/projects/1').send(body()),
      request(app).patch('/api/admin/projects/1').send({ isPublished: true }),
      request(app).delete('/api/admin/projects/1'),
      request(app).post('/api/admin/projects/1/media'),
      request(app).post('/api/admin/projects/1/media/external').send({}),
      request(app)
        .put('/api/admin/projects/1/media/order')
        .send({ ids: [1] }),
      request(app).patch('/api/admin/projects/1/media/1').send({}),
      request(app).delete('/api/admin/projects/1/media/1'),
    ]);
    expect(responses.map((res) => res.status)).toEqual(Array(11).fill(401));
  });

  it('crea como borrador con slug generado, campos vacíos como null y ficha técnica', async () => {
    const res = await create({
      client: '  ',
      technicalSpecs: [{ label: ' Sondeos ', value: '12' }],
    });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      slug: 'estudio-de-suelos-torre-norte',
      isPublished: false,
      isFeatured: false,
      client: null,
      location: 'Florencia, Caquetá',
      startDate: '2026-03',
      isOngoing: true,
      endDate: null,
      excerpt: 'Descripción completa del proyecto.',
      technicalSpecs: [{ label: 'Sondeos', value: '12' }],
      category: { slug: 'suelos' },
      media: [],
    });
  });

  it('genera el slug sin tildes ni eñ y agrega sufijo incremental si se repite', async () => {
    expect((await create({ title: 'Cimentación Ñandú – Fase 1' })).body.data.slug).toBe(
      'cimentacion-nandu-fase-1',
    );
    await create();
    expect((await create()).body.data.slug).toBe('estudio-de-suelos-torre-norte-2');
    expect((await create()).body.data.slug).toBe('estudio-de-suelos-torre-norte-3');
  });

  it('ignora un slug enviado por el cliente', async () => {
    expect((await create({ slug: 'mi-slug' })).body.data.slug).toBe(
      'estudio-de-suelos-torre-norte',
    );
  });

  it('la descripción larga se resume en un extracto', async () => {
    const res = await create({ description: `${'palabra '.repeat(60)}final` });
    const { excerpt } = res.body.data;
    expect(excerpt.length).toBeLessThanOrEqual(161);
    expect(excerpt.endsWith('palabra…')).toBe(true);
  });

  it('rechaza datos inválidos', async () => {
    const bad = [
      { title: ' ' },
      { categoryId: 'x' },
      { categoryId: suelos + 999 },
      { startDate: '15/03/2026' },
      { startDate: '2026-13' },
      { startDate: '' },
      { technicalSpecs: [{ label: '', value: 'x' }] },
      { technicalSpecs: Array(31).fill({ label: 'a', value: 'b' }) },
      { description: ' ' },
    ];
    for (const extra of bad) expect((await create(extra)).status, JSON.stringify(extra)).toBe(400);
  });

  it('el detalle de admin incluye borradores; un id inexistente da 404', async () => {
    const { id } = (await create()).body.data;
    const res = await request(app).get(`/api/admin/projects/${id}`).set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body.data.description).toBe('Descripción completa del proyecto.');
    const missing = await request(app).get('/api/admin/projects/99999').set('Cookie', cookie);
    expect(missing.status).toBe(404);
  });

  it('actualiza (PUT) y conserva el slug si no se envía', async () => {
    const { id, slug } = (await create()).body.data;
    await addMedia(id);
    const res = await update(id, {
      title: 'Otro título',
      categoryId: concretos,
      isPublished: true,
    });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      title: 'Otro título',
      slug,
      isPublished: true,
      category: { slug: 'concretos' },
    });
    expect((await update(99999)).status).toBe(404);
    expect((await update(id, { categoryId: 99999 })).status).toBe(400);
  });

  it('el PUT exige los estados y el PATCH cambia solo lo indicado', async () => {
    const { id } = (await create()).body.data;
    const put = await request(app)
      .put(`/api/admin/projects/${id}`)
      .set('Cookie', cookie)
      .send(body());
    expect(put.status).toBe(400);

    const patch = (data: object) =>
      request(app).patch(`/api/admin/projects/${id}`).set('Cookie', cookie).send(data);
    await addMedia(id);
    const published = await patch({ isPublished: true });
    expect(published.body.data).toMatchObject({ isPublished: true, isFeatured: false });
    expect((await patch({ isFeatured: true })).body.data).toMatchObject({
      isPublished: true,
      isFeatured: true,
    });
    expect((await patch({})).status).toBe(400);
    const missing = await request(app)
      .patch('/api/admin/projects/99999')
      .set('Cookie', cookie)
      .send({ isPublished: true });
    expect(missing.status).toBe(404);
  });

  it('filtra por búsqueda, categoría, estado y destacados, y pagina', async () => {
    await createPublished({ title: 'Alfa', isFeatured: true });
    await create({ title: 'Beta', categoryId: concretos });
    await createPublished({ title: 'Alfa dos', categoryId: concretos });

    expect(titles(await adminList())).toEqual(['Alfa dos', 'Beta', 'Alfa']);
    expect(titles(await adminList('?search=alfa'))).toEqual(['Alfa dos', 'Alfa']);
    expect(titles(await adminList('?category=concretos'))).toEqual(['Alfa dos', 'Beta']);
    expect(titles(await adminList('?status=draft'))).toEqual(['Beta']);
    expect(titles(await adminList('?status=published'))).toEqual(['Alfa dos', 'Alfa']);
    expect(titles(await adminList('?featured=true'))).toEqual(['Alfa']);

    const page = await adminList('?limit=2&page=2');
    expect(titles(page)).toEqual(['Alfa']);
    expect(page.body.meta).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });

    expect((await adminList('?status=otro')).status).toBe(400);
    expect((await adminList('?limit=500')).status).toBe(400);
  });

  it('elimina el proyecto y sus medios, borrando primero en Cloudinary', async () => {
    const { id } = (await create()).body.data;
    await prisma.projectMedia.createMany({
      data: [
        { projectId: id, type: 'IMAGE', publicId: 'geocon/a', url: 'https://x/a.jpg' },
        { projectId: id, type: 'VIDEO', publicId: 'geocon/b', url: 'https://x/b.mp4' },
        {
          projectId: id,
          type: 'VIDEO',
          source: 'EXTERNAL',
          url: 'https://www.youtube.com/embed/x',
        },
      ],
    });

    expect(
      (await request(app).delete(`/api/admin/projects/${id}`).set('Cookie', cookie)).status,
    ).toBe(204);
    expect(vi.mocked(deleteFromCloudinary).mock.calls).toEqual([
      ['geocon/a', 'IMAGE'],
      ['geocon/b', 'VIDEO'],
    ]);
    expect(await prisma.project.count()).toBe(0);
    expect(await prisma.projectMedia.count()).toBe(0);
  });

  it('si Cloudinary falla al eliminar, el proyecto se conserva', async () => {
    const { id } = (await create()).body.data;
    await prisma.projectMedia.create({
      data: { projectId: id, type: 'IMAGE', publicId: 'geocon/a', url: 'https://x/a.jpg' },
    });
    vi.mocked(deleteFromCloudinary).mockRejectedValue(new Error('sin red'));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(
      (await request(app).delete(`/api/admin/projects/${id}`).set('Cookie', cookie)).status,
    ).toBe(500);
    expect(await prisma.project.count()).toBe(1);
    expect(await prisma.projectMedia.count()).toBe(1);
  });

  it('un proyecto inexistente al eliminar da 404', async () => {
    const res = await request(app).delete('/api/admin/projects/99999').set('Cookie', cookie);
    expect(res.status).toBe(404);
  });
});

describe('proyectos — ubicación y fechas', () => {
  it('la ubicación es obligatoria', async () => {
    expect((await create({ location: '' })).status).toBe(400);
    expect((await create({ location: '   ' })).status).toBe(400);
    const res = await request(app)
      .post('/api/admin/projects')
      .set('Cookie', cookie)
      .send({ ...body(), location: undefined });
    expect(res.status).toBe(400);
  });

  it('en ejecución guarda la fecha de fin como null, aunque se envíe', async () => {
    const res = await create({ isOngoing: true, endDate: '2026-08' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ isOngoing: true, endDate: null });
  });

  it('finalizado exige fecha de fin no anterior al inicio', async () => {
    const ok = await create({ isOngoing: false, startDate: '2026-03', endDate: '2026-06' });
    expect(ok.status).toBe(201);
    expect(ok.body.data).toMatchObject({
      isOngoing: false,
      startDate: '2026-03',
      endDate: '2026-06',
    });

    expect(
      (await create({ isOngoing: false, startDate: '2026-03', endDate: '2026-03' })).status,
    ).toBe(201);
    for (const endDate of [undefined, null, '', '2026-02', '2025-12']) {
      const res = await create({ isOngoing: false, startDate: '2026-03', endDate });
      expect(res.status, String(endDate)).toBe(400);
      expect(res.body.error.details[0].path).toBe('endDate');
    }
  });

  it('al editar, pasar a en ejecución limpia la fecha de fin', async () => {
    const { id } = (await create({ isOngoing: false, endDate: '2026-06' })).body.data;
    const res = await update(id, { isOngoing: true, endDate: '2026-06' });
    expect(res.body.data).toMatchObject({ isOngoing: true, endDate: null });
    expect((await update(id, { isOngoing: false })).status).toBe(400);
  });
});

describe('proyectos — publicar exige medios', () => {
  const message = 'Agrega al menos una foto o video antes de publicar';
  const patch = (id: number, data: object) =>
    request(app).patch(`/api/admin/projects/${id}`).set('Cookie', cookie).send(data);

  it('permite guardar borradores sin medios', async () => {
    const res = await create();
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ isPublished: false, media: [] });
  });

  it('PATCH rechaza publicar sin medios y publica con uno', async () => {
    const { id } = (await create()).body.data;
    const denied = await patch(id, { isPublished: true });
    expect(denied.status).toBe(400);
    expect(denied.body.error.message).toBe(message);
    expect((await patch(id, { isFeatured: true })).status).toBe(200);

    await addMedia(id);
    expect((await patch(id, { isPublished: true })).body.data.isPublished).toBe(true);
    expect((await patch(id, { isPublished: false })).body.data.isPublished).toBe(false);
  });

  it('PUT y creación rechazan publicar sin medios', async () => {
    const created = await create({ isPublished: true });
    expect(created.status).toBe(400);
    expect(created.body.error.message).toBe(message);
    expect(await prisma.project.count()).toBe(0);

    const { id } = (await create()).body.data;
    const put = await update(id, { isPublished: true });
    expect(put.status).toBe(400);
    expect(put.body.error.message).toBe(message);
    expect((await prisma.project.findUniqueOrThrow({ where: { id } })).isPublished).toBe(false);

    await addMedia(id);
    expect((await update(id, { isPublished: true })).status).toBe(200);
  });
});

describe('proyectos — sitio público', () => {
  it('solo muestra publicados, sin exigir sesión', async () => {
    await createPublished({ title: 'Publicado' });
    await create({ title: 'Borrador' });
    const res = await request(app).get('/api/projects');
    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(['Publicado']);
    expect(res.body.meta.total).toBe(1);
  });

  it('ignora el filtro de administración status', async () => {
    await createPublished({ title: 'Publicado' });
    await create({ title: 'Borrador' });
    expect(titles(await request(app).get('/api/projects?status=draft'))).toEqual(['Publicado']);
  });

  it('filtra por categoría y destacados y pagina', async () => {
    await createPublished({ title: 'A', isFeatured: true });
    await createPublished({ title: 'B', categoryId: concretos });
    await createPublished({ title: 'C' });

    expect(titles(await request(app).get('/api/projects?category=concretos'))).toEqual(['B']);
    expect(titles(await request(app).get('/api/projects?featured=true'))).toEqual(['A']);
    const page = await request(app).get('/api/projects?limit=2');
    expect(titles(page)).toEqual(['C', 'B']);
    expect(page.body.meta).toMatchObject({ total: 3, totalPages: 2 });
  });

  it('busca por título sin mostrar borradores', async () => {
    await createPublished({ title: 'Puente Orteguaza' });
    await createPublished({ title: 'Vía Morelia' });
    await create({ title: 'Puente en borrador' });

    expect(titles(await request(app).get('/api/projects?search=puente'))).toEqual([
      'Puente Orteguaza',
    ]);
  });

  it('el listado trae la portada y no expone publicId', async () => {
    const { id } = (await createPublished()).body.data;
    await prisma.projectMedia.createMany({
      data: [
        {
          projectId: id,
          type: 'IMAGE',
          publicId: 'geocon/a',
          url: 'https://x/a.jpg',
          sortOrder: 0,
        },
        {
          projectId: id,
          type: 'IMAGE',
          publicId: 'geocon/b',
          url: 'https://x/b.jpg',
          sortOrder: 1,
          isCover: true,
        },
      ],
    });
    const res = await request(app).get('/api/projects');
    expect(res.body.data[0].cover).toMatchObject({ url: 'https://x/b.jpg', isCover: true });
    expect(res.body.data[0].cover).not.toHaveProperty('publicId');
    expect(res.body.data[0]).not.toHaveProperty('media');
  });

  it('oculta los proyectos de una categoría desactivada', async () => {
    await createPublished();
    await prisma.category.update({ where: { id: suelos }, data: { isActive: false } });
    expect((await request(app).get('/api/projects')).body.data).toEqual([]);
    expect((await request(app).get('/api/projects/estudio-de-suelos-torre-norte')).status).toBe(
      404,
    );
  });

  it('el detalle trae ficha técnica y galería ordenada; un borrador da 404', async () => {
    const published = (await create({ technicalSpecs: [{ label: 'Profundidad', value: '15 m' }] }))
      .body.data;
    await prisma.projectMedia.createMany({
      data: [
        { projectId: published.id, type: 'IMAGE', url: 'https://x/2.jpg', sortOrder: 2 },
        { projectId: published.id, type: 'IMAGE', url: 'https://x/1.jpg', sortOrder: 1 },
      ],
    });
    await prisma.project.update({ where: { id: published.id }, data: { isPublished: true } });
    const draft = (await create({ title: 'Oculto' })).body.data;

    const res = await request(app).get(`/api/projects/${published.slug}`);
    expect(res.status).toBe(200);
    expect(res.body.data.technicalSpecs).toEqual([{ label: 'Profundidad', value: '15 m' }]);
    expect(res.body.data.media.map((m: { url: string }) => m.url)).toEqual([
      'https://x/1.jpg',
      'https://x/2.jpg',
    ]);
    expect((await request(app).get(`/api/projects/${draft.slug}`)).status).toBe(404);
    expect((await request(app).get('/api/projects/no-existe')).status).toBe(404);
  });

  it('una ficha técnica dañada en la BD se entrega vacía en lugar de fallar', async () => {
    const { id, slug } = (await createPublished()).body.data;
    await prisma.project.update({ where: { id }, data: { technicalSpecs: [{ label: 1 }] } });
    const res = await request(app).get(`/api/projects/${slug}`);
    expect(res.status).toBe(200);
    expect(res.body.data.technicalSpecs).toEqual([]);
  });
});
