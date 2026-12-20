---
description: Implementa un módulo de dominio completo (shared → backend → frontend) siguiendo la arquitectura
argument-hint: <dominio> (p. ej. projects, services, contact, messages, site-config)
---

Implementa el módulo **$ARGUMENTS**.

1. Lee `docs/PRD.md` y `docs/ARQUITECTURA.md` (secciones del dominio, modelo Prisma y endpoints). Si falta información o hay contradicciones, pregunta antes de escribir código.
2. Presenta un plan breve (archivos a crear/modificar en cada paquete) y espera confirmación.
3. Orden de implementación:
   - `shared/src/schemas/` y `shared/src/types/` (Zod + `z.infer`), exportados desde `shared/src/index.ts`.
   - Backend: `services/` → `controllers/` → `routes/` (+ middlewares `validate`/`requireAuth` donde aplique).
   - Pruebas en `backend/tests/` (casos felices, validación, auth, 404).
   - Frontend: `services/` → `features/<dominio>/` → `pages/` → `routes/`.
4. Respeta las reglas de `CLAUDE.md` (sin `schemas/` fuera de shared, sin archivos en disco, Prisma solo en servicios).
5. Termina ejecutando `/verificar` y resume qué se hizo y qué quedó pendiente.
