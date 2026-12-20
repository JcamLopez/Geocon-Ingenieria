---
description: Verifica el monorepo (typecheck, pruebas y esquema Prisma) y reporta resultados
---

Ejecuta, en este orden, y reporta el resultado de cada paso sin ocultar errores:

1. `npx prisma validate --schema backend/prisma/schema.prisma`
2. `npm run typecheck`
3. `npm run lint`
4. `npm run test`

Si algún paso falla, muestra el error relevante, propone la corrección y pregunta antes de aplicar cambios grandes. Si un script aún no existe (proyecto en fase inicial), indícalo y continúa con el siguiente.
