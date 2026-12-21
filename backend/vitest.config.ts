import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Valores ficticios: las pruebas actuales no se conectan a la base de datos.
    env: {
      NODE_ENV: 'test',
      CORS_ORIGIN: 'http://localhost:5173',
      DATABASE_URL: 'mysql://user:password@localhost:3306/geocon_test',
      JWT_SECRET: 'test-secret-test-secret-test-secret',
    },
  },
});
