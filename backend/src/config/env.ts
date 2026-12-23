import { z } from 'zod';

try {
  process.loadEnvFile(process.env.NODE_ENV === 'test' ? '.env.test' : '.env');
} catch (error) {
  // Sin archivo se usan las variables ya definidas en el entorno.
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
}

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
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error(`Variables de entorno inválidas:\n${z.prettifyError(result.error)}`);
  process.exit(1);
}

export const env = result.data;
