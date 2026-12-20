#!/usr/bin/env node
// PostToolUse (Edit|MultiEdit|Write): si se editó un schema.prisma, ejecuta `prisma validate`.
// Si la validación falla, sale con código 2 para que Claude vea el error y lo corrija.

import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

let raw = '';
for await (const chunk of process.stdin) raw += chunk;

let input = {};
try {
  input = JSON.parse(raw);
} catch {
  process.exit(0);
}

const filePath = String(input?.tool_input?.file_path ?? '');
if (!/schema\.prisma$/i.test(filePath)) process.exit(0);

const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const backendDir = path.join(projectDir, 'backend');

// Prisma CLI local (hoisted en la raíz o dentro de backend). Se ejecuta con node para evitar .cmd en Windows.
const prismaCli = [
  path.join(projectDir, 'node_modules', 'prisma', 'build', 'index.js'),
  path.join(backendDir, 'node_modules', 'prisma', 'build', 'index.js'),
].find((p) => existsSync(p));

if (!prismaCli) {
  console.log('[validate-prisma] Prisma aún no está instalado; se omite la validación.');
  process.exit(0);
}

const result = spawnSync(process.execPath, [prismaCli, 'validate', '--schema', filePath], {
  cwd: backendDir,
  encoding: 'utf8',
  env: {
    ...process.env,
    // `prisma validate` solo necesita que la variable exista; no se conecta a la BD.
    DATABASE_URL: process.env.DATABASE_URL || 'mysql://user:password@localhost:3306/placeholder',
  },
});

if (result.status !== 0) {
  process.stderr.write(
    `[validate-prisma] schema.prisma no es válido:\n${result.stderr || result.stdout || result.error?.message || ''}\n`,
  );
  process.exit(2);
}

console.log('[validate-prisma] schema.prisma válido.');
process.exit(0);
