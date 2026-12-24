import { z } from 'zod';

try {
  process.loadEnvFile(process.env.NODE_ENV === 'test' ? '.env.test' : '.env');
} catch (error) {
  // Sin archivo se usan las variables ya definidas en el entorno.
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
}

/** En el archivo de entorno, `CLAVE=` significa "sin configurar". */
const optional = z
  .string()
  .optional()
  .transform((value) => value || undefined);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.url(),
  DATABASE_URL: z.string().startsWith('mysql://'),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('8h'),
  // Opcionales: sin ellos la API arranca, pero subir medios responde 503.
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  CLOUDINARY_FOLDER: z.string().min(1).default('geocon'),
  // Correo opcional: Resend si hay clave; si no, SMTP si hay servidor; si no, solo se avisa en el log.
  MAIL_FROM: optional,
  RESEND_API_KEY: optional,
  SMTP_HOST: optional,
  SMTP_PORT: z.preprocess(
    (value) => value || undefined,
    z.coerce.number().int().positive().default(587),
  ),
  SMTP_USER: optional,
  SMTP_PASS: optional,
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error(`Variables de entorno inválidas:\n${z.prettifyError(result.error)}`);
  process.exit(1);
}

export const env = result.data;
