import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { contactStore } from '../src/middlewares/rateLimit.js';
import { sendContactNotification } from '../src/services/mailService.js';

vi.mock('../src/services/mailService.js', () => ({ sendContactNotification: vi.fn() }));

const send = vi.mocked(sendContactNotification);

async function clean() {
  await prisma.contactMessage.deleteMany();
  await prisma.siteConfig.deleteMany();
}

beforeAll(async () => {
  await clean();
  await prisma.siteConfig.create({
    data: { companyName: 'GEOCON', contactRecipientEmail: 'receptor@example.com' },
  });
});

beforeEach(async () => {
  await prisma.contactMessage.deleteMany();
  await contactStore.resetAll();
  send.mockReset().mockResolvedValue(true);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterAll(async () => {
  await clean();
  await prisma.$disconnect();
});

const body = (extra: object = {}) => ({
  name: 'Ana Pérez',
  email: 'ana@example.com',
  message: 'Necesito un estudio de suelos',
  acceptsDataPolicy: true,
  ...extra,
});

const post = (extra: object = {}) => request(app).post('/api/contact').send(body(extra));

describe('formulario de contacto', () => {
  it('guarda el mensaje y notifica al correo receptor', async () => {
    const res = await post({ phone: ' ', subject: 'Cotización\nurgente' });
    expect(res.status).toBe(201);

    const saved = await prisma.contactMessage.findUniqueOrThrow({
      where: { id: res.body.data.id },
    });
    expect(saved).toMatchObject({
      name: 'Ana Pérez',
      phone: null,
      subject: 'Cotización urgente',
      status: 'NEW',
      emailSent: true,
      emailError: null,
    });
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'ana@example.com' }),
      'receptor@example.com',
    );
  });

  it('si el correo falla, responde éxito y conserva el mensaje', async () => {
    send.mockRejectedValue(new Error('x'.repeat(900)));
    expect((await post()).status).toBe(201);
    const [saved] = await prisma.contactMessage.findMany();
    expect(saved).toMatchObject({ emailSent: false, emailError: 'x'.repeat(500) });
  });

  it('sin proveedor de correo, guarda y lo deja anotado', async () => {
    send.mockResolvedValue(false);
    expect((await post()).status).toBe(201);
    const [saved] = await prisma.contactMessage.findMany();
    expect(saved).toMatchObject({ emailSent: false, emailError: 'Correo no configurado' });
  });

  it('valida los campos y la aceptación de datos', async () => {
    const res = await post({ name: '', email: 'mal', message: '', acceptsDataPolicy: false });
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d: { path: string }) => d.path)).toEqual([
      'name',
      'email',
      'message',
      'acceptsDataPolicy',
    ]);
    expect(await prisma.contactMessage.count()).toBe(0);
    expect(send).not.toHaveBeenCalled();
  });

  it('con el honeypot lleno responde 201 sin guardar ni enviar', async () => {
    expect((await post({ website: 'http://spam.example' })).status).toBe(201);
    expect(await prisma.contactMessage.count()).toBe(0);
    expect(send).not.toHaveBeenCalled();
  });

  it('limita a 5 envíos por IP', async () => {
    for (let i = 0; i < 5; i++) expect((await post()).status).toBe(201);
    const res = await post();
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('TOO_MANY_REQUESTS');
    expect(await prisma.contactMessage.count()).toBe(5);
  });
});
