import nodemailer from 'nodemailer';
import { Resend } from 'resend';
import { env } from '../config/env.js';

export interface ContactNotification {
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  serviceInterest: string | null;
  subject: string | null;
  message: string;
}

const entities: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => entities[char]!);

function buildMail(contact: ContactNotification, to: string) {
  const rows = [
    ['Nombre', contact.name],
    ['Correo', contact.email],
    ['Teléfono', contact.phone],
    ['Empresa', contact.company],
    ['Servicio de interés', contact.serviceInterest],
    ['Asunto', contact.subject],
    ['Mensaje', contact.message],
  ].filter((row): row is [string, string] => Boolean(row[1]));

  return {
    to,
    replyTo: contact.email,
    subject: `Nuevo mensaje web: ${contact.subject ?? contact.name}`,
    text: rows.map(([label, value]) => `${label}: ${value}`).join('\n'),
    html: rows
      .map(
        ([label, value]) =>
          `<p><strong>${label}:</strong><br>${escapeHtml(value).replace(/\n/g, '<br>')}</p>`,
      )
      .join(''),
  };
}

/**
 * Resend si hay `RESEND_API_KEY`; si no, SMTP si hay `SMTP_HOST`.
 * Devuelve `false` si no hay proveedor y lanza si el envío falla.
 */
export async function sendContactNotification(contact: ContactNotification, to: string) {
  const mail = buildMail(contact, to);

  if (env.RESEND_API_KEY) {
    const from = env.MAIL_FROM || 'onboarding@resend.dev';
    // El SDK no lanza: devuelve el error.
    const { error } = await new Resend(env.RESEND_API_KEY).emails.send({ from, ...mail });
    if (error) throw new Error(error.message);
    return true;
  }

  if (env.SMTP_HOST) {
    const transport = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
      // El visitante espera la respuesta: no dejarlo colgado si el servidor no contesta.
      connectionTimeout: 10_000,
      socketTimeout: 10_000,
    });
    await transport.sendMail({ from: env.MAIL_FROM || env.SMTP_USER, ...mail });
    return true;
  }

  console.warn('Correo no configurado: el mensaje quedó guardado, pero no se notificó.');
  return false;
}
