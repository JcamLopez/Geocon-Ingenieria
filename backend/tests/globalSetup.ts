import { execSync } from 'node:child_process';

export default async function setup() {
  process.env.NODE_ENV = 'test';
  const { env } = await import('../src/config/env.js');

  // Las pruebas borran datos: jamás contra una base que no sea de pruebas.
  if (!new URL(env.DATABASE_URL).pathname.endsWith('_test')) {
    throw new Error('DATABASE_URL de pruebas debe apuntar a una base terminada en "_test"');
  }

  execSync('npx prisma migrate deploy', { stdio: 'inherit' });
}
