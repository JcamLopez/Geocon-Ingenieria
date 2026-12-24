import type { ContactMessageInput } from '@geocon/shared';
import { prisma } from '../config/prisma.js';
import { sendContactNotification } from './mailService.js';

interface Sender {
  ipAddress?: string;
  userAgent?: string;
}

/** Primero se guarda: un fallo del correo nunca pierde el mensaje. */
export async function createMessage(
  { acceptsDataPolicy: _accepted, website: _honeypot, ...input }: ContactMessageInput,
  { ipAddress, userAgent }: Sender,
) {
  const message = await prisma.contactMessage.create({
    data: {
      ...input,
      ipAddress: ipAddress?.slice(0, 45),
      userAgent: userAgent?.slice(0, 300),
    },
  });
  await notify(message.id, input);
  return { id: message.id };
}

async function notify(id: number, input: Parameters<typeof sendContactNotification>[0]) {
  try {
    const config = await prisma.siteConfig.findUniqueOrThrow({
      where: { id: 1 },
      select: { contactRecipientEmail: true },
    });
    const sent = await sendContactNotification(input, config.contactRecipientEmail);
    await prisma.contactMessage.update({
      where: { id },
      data: sent ? { emailSent: true } : { emailError: 'Correo no configurado' },
    });
  } catch (error) {
    console.error('No se pudo enviar la notificación de contacto:', error);
    const emailError = (error instanceof Error ? error.message : String(error)).slice(0, 500);
    // El mensaje ya está guardado: el visitante recibe éxito aunque esto también falle.
    await prisma.contactMessage
      .update({ where: { id }, data: { emailError } })
      .catch(console.error);
  }
}
