import { changePasswordSchema, passwordSchema, roleSchema } from '@geocon/shared';
import { Role } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { createUser, PASSWORD, sessionCookie } from './helpers.js';

const email = 'auth@example.com';

beforeAll(async () => {
  await prisma.user.deleteMany();
  await createUser(email);
});

afterAll(async () => {
  await prisma.user.deleteMany();
  await prisma.$disconnect();
});

const login = (body: object) => request(app).post('/api/auth/login').send(body);

describe('esquemas', () => {
  it('los roles coinciden con Prisma', () => {
    expect(roleSchema.options).toEqual(Object.values(Role));
  });

  it('valida longitud en bytes y que la contraseña cambie', () => {
    expect(passwordSchema.safeParse('ñ'.repeat(36)).success).toBe(true);
    expect(passwordSchema.safeParse('ñ'.repeat(37)).success).toBe(false);
    expect(
      changePasswordSchema.safeParse({ currentPassword: PASSWORD, newPassword: PASSWORD }).success,
    ).toBe(false);
  });
});

describe('autenticación', () => {
  it('login correcto entrega cookie httpOnly y permite /me y /logout', async () => {
    const agent = request.agent(app);
    const res = await agent
      .post('/api/auth/login')
      .send({ email: ` ${email.toUpperCase()} `, password: PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ email, role: 'ADMIN' });
    expect(res.body.data).not.toHaveProperty('passwordHash');
    const cookie = res.headers['set-cookie']![0];
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe(email);
    expect(me.body.data).not.toHaveProperty('passwordHash');

    const logout = await agent.post('/api/auth/logout');
    expect(logout.status).toBe(204);
    expect(logout.headers['set-cookie']![0]).toMatch(/geocon_session=;.*1970/);
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });

  it('responde igual ante contraseña errónea y correo inexistente', async () => {
    const wrong = await login({ email, password: 'otra-clave' });
    const unknown = await login({ email: 'nadie@example.com', password: PASSWORD });

    expect(wrong.status).toBe(401);
    expect(wrong.headers['set-cookie']).toBeUndefined();
    expect(unknown.body).toEqual(wrong.body);
  });

  it('rechaza datos inválidos y sesiones ausentes o falsas', async () => {
    expect((await login({ email: 'mal' })).body.error.code).toBe('VALIDATION_ERROR');
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    const forged = await request(app).get('/api/auth/me').set('Cookie', 'geocon_session=falso');
    expect(forged.status).toBe(401);
  });

  it('cambiar la contraseña exige la actual e invalida las sesiones anteriores', async () => {
    const user = await createUser('cambio@example.com');
    const oldCookie = sessionCookie(user);
    const change = (currentPassword: string) =>
      request(app)
        .put('/api/auth/password')
        .set('Cookie', oldCookie)
        .send({ currentPassword, newPassword: 'clave-nueva-456' });

    expect((await change('equivocada')).status).toBe(400);

    const res = await change(PASSWORD);
    expect(res.status).toBe(204);
    const newCookie = res.headers['set-cookie']![0]!;
    expect((await request(app).get('/api/auth/me').set('Cookie', oldCookie)).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set('Cookie', newCookie)).status).toBe(200);
  });

  it('edita el perfil propio; cambiar el correo exige la contraseña actual', async () => {
    const user = await createUser('perfil@example.com');
    await createUser('ocupado@example.com');
    const cookie = sessionCookie(user);
    const patch = (body: object) =>
      request(app).patch('/api/auth/me').set('Cookie', cookie).send(body);

    const renamed = await patch({ name: 'Nuevo Nombre', email: 'PERFIL@example.com' });
    expect(renamed.status).toBe(200);
    expect(renamed.body.data).toMatchObject({ name: 'Nuevo Nombre', email: 'perfil@example.com' });
    expect(renamed.body.data).not.toHaveProperty('passwordHash');

    const base = { name: 'Nuevo Nombre', email: 'nuevo@example.com' };
    expect((await patch(base)).status).toBe(400);
    expect((await patch({ ...base, currentPassword: 'equivocada' })).status).toBe(400);
    expect(
      (await patch({ ...base, email: 'ocupado@example.com', currentPassword: PASSWORD })).status,
    ).toBe(409);

    const changed = await patch({ ...base, currentPassword: PASSWORD });
    expect(changed.status).toBe(200);
    expect(changed.body.data.email).toBe('nuevo@example.com');
    expect((await request(app).get('/api/auth/me').set('Cookie', cookie)).body.data.email).toBe(
      'nuevo@example.com',
    );
    expect((await request(app).patch('/api/auth/me').send(base)).status).toBe(401);
  });

  // Debe ir al final: agota el límite de intentos de este archivo.
  it('limita los intentos de login', async () => {
    let status = 0;
    for (let i = 0; i < 11 && status !== 429; i++) {
      status = (await login({ email: 'mal' })).status;
    }
    expect(status).toBe(429);
  });
});
