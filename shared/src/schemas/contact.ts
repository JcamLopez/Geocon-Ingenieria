import { z } from 'zod';
import { emailSchema, optionalText } from './common.js';

export const messageStatusSchema = z.enum(['NEW', 'READ', 'ARCHIVED']);

/** Texto de una sola línea: sin saltos que se cuelen en el asunto del correo. */
const singleLine = (max: number) =>
  optionalText(max).transform((value) => value?.replace(/\s+/g, ' ') ?? null);

export const contactMessageSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Ingresa tu nombre')
    .max(120, 'Máximo 120 caracteres')
    .transform((value) => value.replace(/\s+/g, ' ')),
  email: emailSchema,
  phone: singleLine(30),
  company: singleLine(150),
  /** Nombre del servicio elegido. */
  serviceInterest: singleLine(200),
  subject: singleLine(200),
  message: z.string().trim().min(1, 'Escribe tu mensaje').max(5000, 'Máximo 5000 caracteres'),
  /** Se exige, pero no se guarda. */
  acceptsDataPolicy: z.literal(true, { error: 'Debes aceptar el tratamiento de datos' }),
  /** Honeypot: oculto en el formulario; si llega con valor, es un bot. */
  website: z.string().max(200).optional(),
});

export const messageFilterSchema = z.object({
  /** Sin `status`: bandeja de entrada (leídos y sin leer). */
  status: messageStatusSchema.optional(),
  /** Busca en nombre y correo */
  search: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const messageUpdateSchema = z.object({ status: messageStatusSchema });
