import { messageStatusSchema } from '@geocon/shared';
import { MessageStatus } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { createUser, sessionCookie } from './helpers.js';

let cookie: string;

async function clean() {
  await prisma.contactMessage.deleteMany();
  await prisma.servicePrice.deleteMany();
  await prisma.project.deleteMany();
  await prisma.category.deleteMany();
}

beforeAll(async () => {
  await prisma.user.deleteMany();
  cookie = sessionCookie(await createUser('buzon@example.com'));
});

beforeEach(clean);

afterAll(async () => {
  await clean();
  await prisma.user.deleteMany();
  await prisma.$disconnect();
});

const make = (name: string, extra: { status?: MessageStatus; minute?: number } = {}) =>
  prisma.contactMessage.create({
    data: {
      name,
      email: `${name.toLowerCase()}@example.com`,
      message: 'Hola',
      ipAddress: '127.0.0.1',
      status: extra.status,
      createdAt: new Date(Date.UTC(2026, 0, 1, 0, extra.minute ?? 0)),
    },
  });

const api = (method: 'get' | 'patch' | 'delete', path: string) =>
  request(app)[method](`/api/admin/${path}`).set('Cookie', cookie);

const names = (res: request.Response) => res.body.data.map((m: { name: string }) => m.name);

describe('buzón de mensajes', () => {
  it('los estados coinciden con Prisma', () => {
    expect(messageStatusSchema.options).toEqual(Object.values(MessageStatus));
  });

  it('exige sesión', async () => {
    const responses = await Promise.all([
      request(app).get('/api/admin/messages'),
      request(app).get('/api/admin/messages/1'),
      request(app).patch('/api/admin/messages/1').send({ status: 'READ' }),
      request(app).delete('/api/admin/messages/1'),
      request(app).get('/api/admin/dashboard'),
    ]);
    expect(responses.map((res) => res.status)).toEqual([401, 401, 401, 401, 401]);
  });

  it('lista por fecha, filtra, busca y pagina', async () => {
    await make('Ana', { minute: 1 });
    await make('Beto', { minute: 2, status: 'READ' });
    await make('Carla', { minute: 3, status: 'ARCHIVED' });

    const inbox = await api('get', 'messages');
    expect(names(inbox)).toEqual(['Beto', 'Ana']);
    expect(inbox.body.meta).toEqual({ page: 1, limit: 20, total: 2, totalPages: 1 });
    expect(inbox.body.data[0]).not.toHaveProperty('ipAddress');

    expect(names(await api('get', 'messages?status=NEW'))).toEqual(['Ana']);
    expect(names(await api('get', 'messages?status=READ'))).toEqual(['Beto']);
    expect(names(await api('get', 'messages?status=ARCHIVED'))).toEqual(['Carla']);
    expect(names(await api('get', 'messages?search=beto%40'))).toEqual(['Beto']);
    expect(names(await api('get', 'messages?limit=1&page=2'))).toEqual(['Ana']);
    expect((await api('get', 'messages?status=OTRO')).status).toBe(400);
  });

  it('abrir marca como leído; se puede volver a sin leer y archivar', async () => {
    const { id } = await make('Ana');

    const opened = await api('get', `messages/${id}`);
    expect(opened.body.data.status).toBe('READ');
    expect(opened.body.data.readAt).not.toBeNull();

    const unread = await api('patch', `messages/${id}`).send({ status: 'NEW' });
    expect(unread.body.data).toMatchObject({ status: 'NEW', readAt: null });

    const archived = await api('patch', `messages/${id}`).send({ status: 'ARCHIVED' });
    expect(archived.body.data.status).toBe('ARCHIVED');
    // Abrir un archivado no lo devuelve a la bandeja.
    expect((await api('get', `messages/${id}`)).body.data.status).toBe('ARCHIVED');
  });

  it('elimina y responde 404 si no existe', async () => {
    const { id } = await make('Ana');
    expect((await api('delete', `messages/${id}`)).status).toBe(204);
    expect((await api('delete', `messages/${id}`)).status).toBe(404);
    expect((await api('get', `messages/${id}`)).status).toBe(404);
    expect((await api('patch', `messages/${id}`).send({ status: 'READ' })).status).toBe(404);
  });

  it('el escritorio devuelve conteos reales', async () => {
    await make('Ana');
    await make('Beto', { status: 'READ' });
    const { id: categoryId } = await prisma.category.create({
      data: { name: 'Suelos', slug: 'suelos' },
    });
    const project = (slug: string, isPublished: boolean) => ({
      title: slug,
      slug,
      categoryId,
      description: 'd',
      location: 'Florencia',
      startDate: '2026-01',
      isOngoing: true,
      isPublished,
    });
    await prisma.project.createMany({
      data: [project('a', true), project('b', false), project('c', false)],
    });
    await prisma.servicePrice.createMany({
      data: [
        { name: 'Activo', slug: 'activo', categoryId },
        { name: 'Inactivo', slug: 'inactivo', categoryId, isActive: false },
      ],
    });

    const res = await api('get', 'dashboard');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      newMessages: 1,
      publishedProjects: 1,
      draftProjects: 2,
      activeServices: 1,
      categories: 1,
    });
  });
});
