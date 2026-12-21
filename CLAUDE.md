# CLAUDE.md

Sitio web autoadministrable (CMS a medida) de **GEOCON INGENIERÍA Y ARQUITECTURA S.A.S** (Florencia, Caquetá): parte pública (inicio, portafolio, servicios/precios, contacto) y panel admin con JWT en cookie `httpOnly`.

**Antes de implementar cualquier módulo nuevo, lee `docs/PRD.md` y `docs/ARQUITECTURA.md`.** Si algo choca con esos documentos, pregunta antes de desviarte y actualiza el documento en el mismo cambio.

## Código mínimo y mantenible
- **KISS y YAGNI estrictos**: escribe el código mínimo necesario, claro, seguro y fácil de mantener.
- Cero sobre-ingeniería, cero abstracciones innecesarias y cero librerías que no sean estrictamente indispensables.

## Stack
- Monorepo npm workspaces: `shared/`, `backend/`, `frontend/`. `concurrently` en la raíz. **Sin Docker**, MySQL local.
- `shared/` (`@geocon/shared`): esquemas Zod + tipos con `z.infer`. Única fuente de validación.
- `backend/`: Node + Express + TypeScript + Prisma (MySQL) + Vitest/supertest. multer en memoria → Cloudinary. Correo con Resend o Nodemailer.
- `frontend/`: React + Vite + TypeScript + Tailwind CSS + React Router, react-hook-form (con los esquemas de `shared/`) y TanStack Query. ESLint + Prettier. Mobile-first.
- ESM y TypeScript `strict` en todos los paquetes.

## Comandos (raíz)
```bash
npm run dev          # shared (watch) + backend + frontend
npm run build        # shared → backend → frontend
npm run typecheck    # tsc --noEmit en todos los workspaces
npm run lint
npm run test         # Vitest (backend)
npm run db:migrate   # prisma migrate dev
npm run db:seed      # SUPER_ADMIN, SiteConfig, categorías y servicios iniciales
npm run db:studio
npx prisma validate --schema backend/prisma/schema.prisma
```
Un solo workspace: `npm run <script> -w backend` (o `-w frontend`, `-w shared`).

## Reglas estrictas
1. **Esquemas Zod solo en `shared/src/schemas/`.** Prohibido crear `schemas/` en backend o frontend. Tipos de dominio se importan de `@geocon/shared`; `frontend/src/types/` es solo para tipos de UI.
2. **Nunca escribir archivos en disco.** Nada de `diskStorage`, carpeta `uploads/` ni archivos temporales: multer `memoryStorage()` → `upload_stream` de Cloudinary.
3. Al borrar medios o proyectos, **borra primero en Cloudinary** y luego en BD.
4. Capas del backend: `routes → middlewares → controllers → services → Prisma`. Prisma solo en `services/`. Errores con `AppError` + `errorHandler` central; no `try/catch` repetidos en controladores.
5. Toda entrada (`body`, `query`, `params`) se valida con el middleware `validate(schema)`.
6. Respuestas: `{ data, meta? }` en éxito y `{ error: { code, message, details? } }` en error.
7. Variables de entorno validadas con Zod en `backend/src/config/env.ts`. Nunca hardcodear secretos.
8. **No leas ni edites archivos `.env` / `.env.test`.** Usa y actualiza solo los `.env.example` correspondientes.
9. El formulario de contacto **siempre** guarda en MySQL, aunque falle el correo (`emailSent`/`emailError`).
10. Cambios en `schema.prisma` ⇒ crear migración (`db:migrate`), nunca editar migraciones ya aplicadas ni usar `migrate reset` fuera de la BD de pruebas.
11. No instales dependencias nuevas sin justificarlo y avisar.
12. Código e identificadores en inglés; textos de UI en español (es-CO).
13. Sesión solo en cookie `httpOnly` (`sameSite: 'lax'`, `secure` en producción). Nunca guardar tokens en `localStorage`.
14. Roles `SUPER_ADMIN` y `ADMIN`: ningún `ADMIN` puede editar, desactivar ni eliminar al `SUPER_ADMIN`, ni crear otro. Las reglas se aplican en `services/`.
15. Subidas: imágenes ≤ 10 MB, videos ≤ 50 MB, máximo 1 video por petición.
16. Todo endpoint nuevo lleva pruebas en `backend/tests/`. Antes de dar algo por terminado: `npm run typecheck` y `npm run test`.

## Comandos personalizados
- `/nuevo-modulo <dominio>`: implementa un módulo siguiendo la arquitectura.
- `/verificar`: typecheck + pruebas + validación de Prisma.
