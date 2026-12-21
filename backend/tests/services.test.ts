import { priceTypeSchema } from '@geocon/shared';
import { PriceType } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { createUser, sessionCookie } from './helpers.js';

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
  cookie = sessionCookie(await createUser('servicios@example.com'));
});

beforeEach(async () => {
  await clean();
  const make = (name: string, slug: string, sortOrder: number) =>
    prisma.category.create({ data: { name, slug, sortOrder } });
  suelos = (await make('Suelos', 'suelos', 0)).id;
  concretos = (await make('Concretos', 'concretos', 1)).id;
});

afterAll(async () => {
  await clean();
  await prisma.user.deleteMany();
  await prisma.$disconnect();
});

const body = (extra: object = {}) => ({
  name: 'Proctor modificado',
  categoryId: suelos,
  priceType: 'FIXED',
  price: 85000,
  ...extra,
});

const create = (extra: object = {}) =>
  request(app).post('/api/admin/services').set('Cookie', cookie).send(body(extra));

const update = (id: number, extra: object = {}) =>
  request(app)
    .put(`/api/admin/services/${id}`)
    .set('Cookie', cookie)
    .send(body({ isActive: true, ...extra }));

const names = (res: request.Response) => res.body.data.map((s: { name: string }) => s.name);

const adminList = (query = '') =>
  request(app).get(`/api/admin/services${query}`).set('Cookie', cookie);

describe('servicios', () => {
  it('los tipos de precio coinciden con Prisma', () => {
    expect(priceTypeSchema.options).toEqual(Object.values(PriceType));
  });

  it('exige sesión en todas las rutas de administración', async () => {
    const responses = await Promise.all([
      request(app).get('/api/admin/services'),
      request(app).post('/api/admin/services').send(body()),
      request(app)
        .put('/api/admin/services/order')
        .send({ ids: [1] }),
      request(app).put('/api/admin/services/1').send(body()),
      request(app).delete('/api/admin/services/1'),
    ]);
    expect(responses.map((res) => res.status)).toEqual([401, 401, 401, 401, 401]);
  });

  it('crea con precio numérico, slug único y campos vacíos como null', async () => {
    const res = await create({ unit: ' por muestra ', standard: '' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      slug: 'proctor-modificado',
      price: 85000,
      currency: 'COP',
      unit: 'por muestra',
      standard: null,
      isActive: true,
      sortOrder: 0,
      category: { slug: 'suelos' },
    });
    const again = await create();
    expect(again.body.data).toMatchObject({ slug: 'proctor-modificado-2', sortOrder: 1 });
  });

  it('exige precio mayor que cero en FIXED y FROM', async () => {
    for (const priceType of ['FIXED', 'FROM']) {
      for (const price of [undefined, null, 0, -1, '85000']) {
        const res = await create({ priceType, price });
        expect(res.status, `${priceType} ${price}`).toBe(400);
        expect(res.body.error.details[0].path).toBe('price');
      }
    }
    expect((await create({ priceType: 'FROM', price: 1200000 })).status).toBe(201);
    expect((await create({ priceType: 'OTRO' })).status).toBe(400);
  });

  it('en QUOTE el precio queda en null, también al editar', async () => {
    const quoted = await create({ priceType: 'QUOTE' });
    expect(quoted.status).toBe(201);
    expect(quoted.body.data.price).toBeNull();

    const fixed = (await create()).body.data;
    expect((await update(fixed.id, { priceType: 'QUOTE' })).body.data.price).toBeNull();
    expect((await update(fixed.id, { priceType: 'FIXED', price: null })).status).toBe(400);
  });

  it('rechaza una categoría inexistente', async () => {
    expect((await create({ categoryId: 999999 })).status).toBe(400);
    const { id } = (await create()).body.data;
    expect((await update(id, { categoryId: 999999 })).status).toBe(400);
  });

  it('el listado público omite inactivos y categorías inactivas', async () => {
    await create({ name: 'Visible' });
    await create({ name: 'Inactivo', isActive: false });
    await create({ name: 'De categoría oculta', categoryId: concretos });
    await prisma.category.update({ where: { id: concretos }, data: { isActive: false } });

    const res = await request(app).get('/api/services');
    expect(res.status).toBe(200);
    expect(names(res)).toEqual(['Visible']);
    expect(names(await adminList())).toEqual(['Visible', 'Inactivo', 'De categoría oculta']);
  });

  it('filtra por categoría y búsqueda', async () => {
    await create({ name: 'Cilindros', categoryId: concretos, standard: 'NTC 673' });
    await create({ name: 'CBR' });
    await create({ name: 'Densidades' });

    // Ordenados por categoría y no por fecha de creación.
    expect(names(await adminList())).toEqual(['CBR', 'Densidades', 'Cilindros']);
    expect(names(await adminList('?category=concretos'))).toEqual(['Cilindros']);
    expect(names(await adminList('?search=ntc'))).toEqual(['Cilindros']);
    expect(names(await adminList('?category=suelos&search=dens'))).toEqual(['Densidades']);
    const publicRes = await request(app).get('/api/services?category=suelos&search=cbr');
    expect(names(publicRes)).toEqual(['CBR']);
    expect((await adminList('?search=a&search=b')).status).toBe(400);
  });

  it('edita, desactiva y al cambiar de categoría queda al final', async () => {
    await create({ name: 'Existente', categoryId: concretos });
    const { id, slug } = (await create()).body.data;

    const res = await update(id, { name: 'Otro nombre', categoryId: concretos, isActive: false });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      name: 'Otro nombre',
      slug,
      isActive: false,
      sortOrder: 1,
      category: { slug: 'concretos' },
    });
    expect((await update(999999)).status).toBe(404);
  });

  it('reordena y elimina', async () => {
    const a = (await create({ name: 'A' })).body.data.id;
    const b = (await create({ name: 'B' })).body.data.id;

    const reorder = await request(app)
      .put('/api/admin/services/order')
      .set('Cookie', cookie)
      .send({ ids: [b, a] });
    expect(reorder.status).toBe(204);
    expect(names(await adminList())).toEqual(['B', 'A']);

    const remove = () => request(app).delete(`/api/admin/services/${a}`).set('Cookie', cookie);
    expect((await remove()).status).toBe(204);
    expect((await remove()).status).toBe(404);
    expect(names(await adminList())).toEqual(['B']);
  });
});
