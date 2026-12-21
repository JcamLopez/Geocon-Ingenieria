import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // La base de datos y el secreto JWT salen del entorno de pruebas (ver el archivo de ejemplo).
    env: { NODE_ENV: 'test', CORS_ORIGIN: 'http://localhost:5173' },
    globalSetup: './tests/globalSetup.ts',
    // Las pruebas comparten la base de datos.
    fileParallelism: false,
  },
});
