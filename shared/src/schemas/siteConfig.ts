import { z } from 'zod';
import { emailSchema, optionalText } from './common.js';

const requiredText = (max: number, message: string) =>
  z.string().trim().min(1, message).max(max, `Máximo ${max} caracteres`);

/** Cifras y credenciales de respaldo técnico (SiteConfig.highlights). */
export const highlightsSchema = z
  .array(
    z.object({
      label: requiredText(100, 'Ingresa la etiqueta'),
      value: requiredText(100, 'Ingresa el valor'),
    }),
  )
  .max(20, 'Máximo 20 cifras');

/** Valores institucionales (SiteConfig.values). */
export const companyValuesSchema = z
  .array(requiredText(100, 'Escribe el valor o quítalo'))
  .max(20, 'Máximo 20 valores');

/** Solo http(s): el valor termina en un `href` o un `iframe` del sitio público. */
const optionalUrl = (max: number) =>
  optionalText(max).refine(
    (value) => value === null || (/^https?:\/\//i.test(value) && z.url().safeParse(value).success),
    'Ingresa una URL que empiece por http:// o https://',
  );

/** PUT reemplaza toda la configuración. */
export const siteConfigSchema = z.object({
  companyName: requiredText(150, 'Ingresa el nombre de la empresa'),
  heroTitle: optionalText(200),
  heroSubtitle: optionalText(300),
  valueProposition: optionalText(5000),
  aboutUs: optionalText(5000),
  mission: optionalText(5000),
  vision: optionalText(5000),
  values: companyValuesSchema,
  highlights: highlightsSchema,
  phonePrimary: optionalText(30),
  phoneSecondary: optionalText(30),
  /** Se guarda solo con dígitos, con indicativo de país. */
  whatsappNumber: optionalText(30)
    .transform((value) => value?.replace(/[\s()+-]/g, '') || null)
    .refine(
      (value) => value === null || /^\d{10,15}$/.test(value),
      'Incluye el indicativo del país, p. ej. 57 312 582 4848',
    ),
  whatsappMessage: optionalText(300),
  publicEmail: optionalText(191).refine(
    (value) => value === null || z.email().safeParse(value).success,
    'Correo inválido',
  ),
  contactRecipientEmail: emailSchema,
  address: optionalText(200),
  city: optionalText(100),
  businessHours: optionalText(200),
  mapEmbedUrl: optionalUrl(1000),
  facebookUrl: optionalUrl(300),
  instagramUrl: optionalUrl(300),
  linkedinUrl: optionalUrl(300),
  youtubeUrl: optionalUrl(300),
  tiktokUrl: optionalUrl(300),
  pricesDisclaimer: optionalText(300),
});
