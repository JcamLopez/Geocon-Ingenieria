import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { createUser, PASSWORD, sessionCookie } from './helpers.js';

let superAdmin: Awaited<ReturnType<typeof createUser>>;
let admin: typeof superAdmin;
let other: typeof superAdmin;

beforeAll(async () => {
  await prisma.user.deleteMany();
  superAdmin = await createUser('super@example.com', 'SUPER_ADMIN');
  admin = await createUser('admin@example.com');
  other = await createUser('otro@example.com');
});

afterAll(async () => {
  await prisma.user.deleteMany();
  await prisma.$disconnect();
});

const as = (user: typeof superAdmin) => {
  const cookie = sessionCookie(user);
  return {
    get: (url: string) => request(app).get(url).set('Cookie', cookie),
    post: (url: string) => request(app).post(url).set('Cookie', cookie),
    put: (url: string) => request(app).put(url).set('Cookie', cookie),
    patch: (url: string) => request(app).patch(url).set('Cookie', cookie),
  };
};

describe('gestión de usuarios', () => {
  it('exige sesión', async () => {
    expect((await request(app).get('/api/admin/users')).status).toBe(401);
  });

  it('lista sin hashes', async () => {
    const res = await as(admin).get('/api/admin/users');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(3);
    for (const user of res.body.data) expect(user).not.toHaveProperty('passwordHash');
  });

  it('ADMIN y SUPER_ADMIN crean usuarios, siempre con rol ADMIN', async () => {
    for (const [actor, email] of [
      [admin, 'nuevo1@example.com'],
      [superAdmin, 'nuevo2@example.com'],
    ] as const) {
      const res = await as(actor)
        .post('/api/admin/users')
        .send({ name: 'Nuevo', email, password: PASSWORD, role: 'SUPER_ADMIN' });
      expect(res.status).toBe(201);
      expect(res.body.data.role).toBe('ADMIN');
      expect(res.body.data).not.toHaveProperty('passwordHash');
    }
  });

  it('rechaza correos repetidos', async () => {
    const res = await as(admin)
      .post('/api/admin/users')
      .send({ name: 'Repetido', email: admin.email, password: PASSWORD });
    expect(res.status).toBe(409);
  });

  it('un ADMIN no puede desactivar ni restablecer contraseñas', async () => {
    for (const target of [other, superAdmin]) {
      const status = await as(admin)
        .patch(`/api/admin/users/${target.id}`)
        .send({ isActive: false });
      const password = await as(admin)
        .put(`/api/admin/users/${target.id}/password`)
        .send({ newPassword: 'clave-nueva-456' });
      expect(status.status).toBe(403);
      expect(password.status).toBe(403);
    }
  });

  it('nadie modifica al SUPER_ADMIN desde la gestión de usuarios', async () => {
    const status = await as(superAdmin)
      .patch(`/api/admin/users/${superAdmin.id}`)
      .send({ isActive: false });
    const password = await as(superAdmin)
      .put(`/api/admin/users/${superAdmin.id}/password`)
      .send({ newPassword: 'clave-nueva-456' });
    expect(status.status).toBe(403);
    expect(password.status).toBe(403);
  });

  it('el SUPER_ADMIN desactiva: el usuario pierde la sesión y el acceso', async () => {
    const res = await as(superAdmin)
      .patch(`/api/admin/users/${other.id}`)
      .send({ isActive: false });
    expect(res.status).toBe(200);
    expect(res.body.data.isActive).toBe(false);
    expect((await as(other).get('/api/auth/me')).status).toBe(401);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: other.email, password: PASSWORD });
    expect(login.status).toBe(401);
  });

  it('el SUPER_ADMIN restablece la contraseña e invalida la sesión', async () => {
    const res = await as(superAdmin)
      .put(`/api/admin/users/${admin.id}/password`)
      .send({ newPassword: 'clave-nueva-456' });
    expect(res.status).toBe(204);
    expect((await as(admin).get('/api/auth/me')).status).toBe(401);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: admin.email, password: 'clave-nueva-456' });
    expect(login.status).toBe(200);
  });

  it('responde 404 y 400 ante ids inexistentes o inválidos', async () => {
    const missing = await as(superAdmin).patch('/api/admin/users/999999').send({ isActive: true });
    const invalid = await as(superAdmin).patch('/api/admin/users/abc').send({ isActive: true });
    expect(missing.status).toBe(404);
    expect(invalid.status).toBe(400);
  });
});
