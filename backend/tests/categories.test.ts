import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { createUser, sessionCookie } from './helpers.js';

let cookie: string;

async function clean() {
  await prisma.project.deleteMany();
  await prisma.servicePrice.deleteMany();
  await prisma.category.deleteMany();
}

beforeAll(async () => {
  await prisma.user.deleteMany();
  cookie = sessionCookie(await createUser('categorias@example.com'));
});

beforeEach(clean);

afterAll(async () => {
  await clean();
  await prisma.user.deleteMany();
  await prisma.$disconnect();
});

const create = (name: string, extra: object = {}) =>
  request(app)
    .post('/api/admin/categories')
    .set('Cookie', cookie)
    .send({ name, ...extra });

const adminList = () => request(app).get('/api/admin/categories').set('Cookie', cookie);

describe('categorías', () => {
  it('exige sesión en todas las rutas de administración', async () => {
    const responses = await Promise.all([
      request(app).get('/api/admin/categories'),
      request(app).post('/api/admin/categories').send({ name: 'X' }),
      request(app)
        .put('/api/admin/categories/order')
        .send({ ids: [1] }),
      request(app).put('/api/admin/categories/1').send({ name: 'X', isActive: true }),
      request(app).delete('/api/admin/categories/1'),
    ]);
    expect(responses.map((res) => res.status)).toEqual([401, 401, 401, 401, 401]);
  });

  it('crea al final, con slug, y rechaza nombres repetidos o vacíos', async () => {
    const first = await create('Ensayos en Suelos');
    const second = await create('Patología');

    expect(first.status).toBe(201);
    expect(first.body.data).toMatchObject({
      slug: 'ensayos-en-suelos',
      sortOrder: 0,
      isActive: true,
      serviceCount: 0,
      projectCount: 0,
    });
    expect(second.body.data).toMatchObject({ slug: 'patologia', sortOrder: 1 });
    expect((await create('Patología')).status).toBe(409);
    expect((await create('  ')).status).toBe(400);
  });

  it('añade sufijo al slug repetido', async () => {
    await create('Obra civil');
    expect((await create('Obra - civil')).body.data.slug).toBe('obra-civil-2');
  });

  it('el listado público solo muestra las activas; el de admin, todas', async () => {
    await create('Visible');
    await create('Oculta', { isActive: false });

    const res = await request(app).get('/api/categories');
    expect(res.status).toBe(200);
    expect(res.body.data.map((c: { name: string }) => c.name)).toEqual(['Visible']);
    expect((await adminList()).body.data).toHaveLength(2);
  });

  it('edita y desactiva sin cambiar el slug', async () => {
    const { id } = (await create('Arquitectura')).body.data;
    const put = (body: object) =>
      request(app).put(`/api/admin/categories/${id}`).set('Cookie', cookie).send(body);

    const res = await put({ name: 'Diseño arquitectónico', isActive: false });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      name: 'Diseño arquitectónico',
      slug: 'arquitectura',
      isActive: false,
    });
    expect((await put({ name: 'Sin estado' })).status).toBe(400);
  });

  it('reordena; con un id inexistente no cambia nada', async () => {
    const a = (await create('A')).body.data.id;
    const b = (await create('B')).body.data.id;
    const reorder = (ids: number[]) =>
      request(app).put('/api/admin/categories/order').set('Cookie', cookie).send({ ids });
    const names = async () => (await adminList()).body.data.map((c: { name: string }) => c.name);

    expect((await reorder([b, a])).status).toBe(204);
    expect(await names()).toEqual(['B', 'A']);
    expect((await reorder([a, 999999])).status).toBe(404);
    expect(await names()).toEqual(['B', 'A']);
    expect((await reorder([a, a])).status).toBe(400);
  });

  it('elimina solo si no está en uso', async () => {
    const withService = (await create('Con servicio')).body.data.id;
    const withProject = (await create('Con proyecto')).body.data.id;
    const empty = (await create('Vacía')).body.data.id;
    await prisma.servicePrice.create({ data: { name: 'S', slug: 's', categoryId: withService } });
    await prisma.project.create({
      data: {
        title: 'P',
        slug: 'p',
        location: 'Florencia',
        startDate: '2026-01',
        isOngoing: true,
        description: 'd',
        categoryId: withProject,
      },
    });
    const remove = (id: number | string) =>
      request(app).delete(`/api/admin/categories/${id}`).set('Cookie', cookie);

    expect((await remove(withService)).status).toBe(409);
    expect((await remove(withProject)).status).toBe(409);
    expect((await remove(empty)).status).toBe(204);
    expect((await remove(empty)).status).toBe(404);
    expect((await remove('abc')).status).toBe(400);
    expect((await adminList()).body.data).toHaveLength(2);
  });
});
