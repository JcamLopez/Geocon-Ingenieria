#!/usr/bin/env node
// PreToolUse (Bash|PowerShell): bloquea comandos que mencionen archivos .env reales.
// Permite .env.example y .env.test.example. Código de salida 2 = bloquear y avisar a Claude.

let raw = '';
for await (const chunk of process.stdin) raw += chunk;

let input = {};
try {
  input = JSON.parse(raw);
} catch {
  process.exit(0);
}

const command = String(input?.tool_input?.command ?? '');

// ".env" precedido por inicio, espacio, separador de ruta, comilla u operador,
// y no seguido de letras (evita "process.env", ".envrc", "dotenv").
const ENV_FILE = /(?:^|[\s/\\'"`=(,;|&<>])(\.env(?:\.[\w-]+)*)(?![\w-])/g;

const blocked = [...command.matchAll(ENV_FILE)]
  .map((m) => m[1])
  .filter((name) => !name.endsWith('.example'));

if (blocked.length > 0) {
  process.stderr.write(
    `Bloqueado por política del proyecto: el comando accede a ${[...new Set(blocked)].join(', ')}. ` +
      'No se permite leer ni modificar archivos .env; usa los archivos .env.example.\n',
  );
  process.exit(2);
}

process.exit(0);
