import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../src/config/env.js';
import { sendContactNotification } from '../src/services/mailService.js';

const { resendSend, smtpSend } = vi.hoisted(() => ({ resendSend: vi.fn(), smtpSend: vi.fn() }));

vi.mock('resend', () => ({
  Resend: class {
    emails = { send: resendSend };
  },
}));
vi.mock('nodemailer', () => ({
  default: { createTransport: () => ({ sendMail: smtpSend }) },
}));

const contact = {
  name: '<b>Ana</b>',
  email: 'ana@example.com',
  phone: null,
  company: null,
  serviceInterest: null,
  subject: null,
  message: 'Hola\n<script>',
};

const send = () => sendContactNotification(contact, 'receptor@example.com');

beforeEach(() => {
  Object.assign(env, { RESEND_API_KEY: undefined, SMTP_HOST: undefined });
  resendSend.mockReset().mockResolvedValue({ error: null });
  smtpSend.mockReset();
});

describe('servicio de correo', () => {
  it('sin configuración no envía y solo avisa', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await send()).toBe(false);
    expect(warn).toHaveBeenCalled();
    expect(resendSend).not.toHaveBeenCalled();
    expect(smtpSend).not.toHaveBeenCalled();
  });

  it('prefiere Resend, escapa el HTML y responde al visitante', async () => {
    Object.assign(env, { RESEND_API_KEY: 'clave', SMTP_HOST: 'smtp.example.com' });
    expect(await send()).toBe(true);
    expect(smtpSend).not.toHaveBeenCalled();
    const mail = resendSend.mock.calls[0]![0];
    expect(mail).toMatchObject({ to: 'receptor@example.com', replyTo: 'ana@example.com' });
    expect(mail.html).toContain('&lt;b&gt;Ana&lt;/b&gt;');
    expect(mail.html).toContain('Hola<br>&lt;script&gt;');
  });

  it('lanza si Resend devuelve un error', async () => {
    env.RESEND_API_KEY = 'clave';
    resendSend.mockResolvedValue({ error: { message: 'dominio sin verificar' } });
    await expect(send()).rejects.toThrow('dominio sin verificar');
  });

  it('usa SMTP si no hay clave de Resend', async () => {
    env.SMTP_HOST = 'smtp.example.com';
    expect(await send()).toBe(true);
    expect(smtpSend).toHaveBeenCalledOnce();
  });
});
