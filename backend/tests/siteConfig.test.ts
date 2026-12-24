import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { createUser, sessionCookie } from './helpers.js';

let cookie: string;

beforeAll(async () => {
  await prisma.user.deleteMany();
  await prisma.siteConfig.deleteMany();
  cookie = sessionCookie(await createUser('config@example.com'));
});

afterAll(async () => {
  await prisma.siteConfig.deleteMany();
  await prisma.user.deleteMany();
  await prisma.$disconnect();
});

const body = (extra: object = {}) => ({
  companyName: 'GEOCON',
  contactRecipientEmail: 'Receptor@Example.com',
  values: ['Respeto'],
  highlights: [{ label: 'Años de experiencia', value: '15' }],
  whatsappNumber: '+57 312 582 4848',
  heroTitle: '  ',
  facebookUrl: 'https://facebook.com/geocon',
  ...extra,
});

const put = (extra: object = {}) =>
  request(app).put('/api/admin/site-config').set('Cookie', cookie).send(body(extra));

describe('configuración del sitio', () => {
  it('sin registro responde 404', async () => {
    expect((await request(app).get('/api/site-config')).status).toBe(404);
  });

  it('exige sesión para leer y actualizar desde el panel', async () => {
    expect((await request(app).get('/api/admin/site-config')).status).toBe(401);
    expect((await request(app).put('/api/admin/site-config').send(body())).status).toBe(401);
    expect(await prisma.siteConfig.count()).toBe(0);
  });

  it('actualiza y normaliza los datos', async () => {
    const res = await put();
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      contactRecipientEmail: 'receptor@example.com',
      whatsappNumber: '573125824848',
      heroTitle: null,
      values: ['Respeto'],
      highlights: [{ label: 'Años de experiencia', value: '15' }],
    });
    expect(res.body.data).not.toHaveProperty('id');

    const read = await request(app).get('/api/admin/site-config').set('Cookie', cookie);
    expect(read.body.data).toEqual(res.body.data);
  });

  it('la respuesta pública nunca incluye el correo receptor', async () => {
    await put();
    const res = await request(app).get('/api/site-config');
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ companyName: 'GEOCON', values: ['Respeto'] });
    expect(res.body.data).not.toHaveProperty('contactRecipientEmail');
    expect(res.text).not.toContain('receptor@example.com');
  });

  it('rechaza datos inválidos', async () => {
    for (const extra of [
      { companyName: '' },
      { contactRecipientEmail: 'mal' },
      { publicEmail: 'mal' },
      { facebookUrl: 'javascript:alert(1)' },
      { whatsappNumber: '123' },
      { values: [''] },
      { highlights: [{ label: 'Sin valor', value: '' }] },
      { values: undefined },
    ]) {
      expect((await put(extra)).status, JSON.stringify(extra)).toBe(400);
    }
  });

  it('un Json dañado no rompe la lectura', async () => {
    await put();
    await prisma.siteConfig.update({ where: { id: 1 }, data: { highlights: { malo: true } } });
    const res = await request(app).get('/api/site-config');
    expect(res.status).toBe(200);
    expect(res.body.data.highlights).toEqual([]);
  });
});
