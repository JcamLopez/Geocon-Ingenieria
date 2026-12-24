# Arquitectura técnica

> Versión 0.2 · Fase 2 (instalación y base de datos) · Complementa a [PRD.md](./PRD.md)

## 1. Visión general

```
┌──────────────────────┐   HTTP/JSON (/api)   ┌──────────────────────────┐
│ frontend (React+Vite)│ ───────────────────▶ │ backend (Express + TS)   │
│ Tailwind, React Router│ ◀─────────────────── │ Prisma ─▶ MySQL local    │
└──────────┬───────────┘                      │ multer(memoria)─▶Cloudinary│
           │  importa esquemas/tipos          │ Nodemailer / Resend      │
           ▼                                  └────────────┬─────────────┘
   ┌──────────────────┐                                    │
   │ shared (Zod + TS)│ ◀──────────────────────────────────┘
   └──────────────────┘
```

- **Monorepo** con npm workspaces (`shared`, `backend`, `frontend`) y `concurrently` en la raíz. **Sin Docker**: MySQL corre localmente.
- **Fuente única de validación**: los esquemas Zod viven en `shared/` y se usan en backend (validar `req.body/query/params`) y frontend (formularios). Los tipos se derivan con `z.infer`.
- **Archivos**: nunca se escriben en disco. multer usa `memoryStorage()` y el buffer se envía por *stream* a Cloudinary.
- Todo el código es **ESM** y **TypeScript estricto**.

## 2. Estructura del repositorio

```
/
├── CLAUDE.md
├── package.json                # workspaces + scripts con concurrently
├── .gitignore
├── docs/
│   ├── PRD.md
│   └── ARQUITECTURA.md
├── .claude/
│   ├── settings.json           # permisos + hooks
│   ├── hooks/                  # scripts Node de los hooks
│   └── commands/               # comandos personalizados de Claude Code
├── shared/
│   ├── src/
│   │   ├── schemas/            # esquemas Zod por dominio (common, siteConfig, auth, user, category, project, media, service, contact)
│   │   ├── types/              # tipos derivados (z.infer) y DTOs de respuesta
│   │   └── index.ts            # barrel de exportación
│   ├── package.json            # "@geocon/shared"
│   └── tsconfig.json
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── src/
│   │   ├── config/             # env (validado con Zod), prisma client
│   │   ├── controllers/        # traducen HTTP ⇄ servicios; sin lógica de negocio
│   │   ├── errors/             # AppError, NotFoundError, etc.
│   │   ├── middlewares/        # auth, validate(schema), upload (multer), rateLimit, errorHandler
│   │   ├── routes/             # routers Express por dominio + index
│   │   ├── services/           # lógica de negocio + acceso a datos (Prisma) + integraciones
│   │   ├── types/              # tipos solo del backend (p. ej. augmentation de Express Request)
│   │   ├── utils/              # slugify, asyncHandler, paginación, etc.
│   │   ├── app.ts              # crea y configura la app Express (sin listen) → testeable
│   │   └── server.ts           # arranque: listen + cierre ordenado
│   ├── tests/                  # Vitest + supertest
│   ├── .env.example
│   ├── .env.test.example
│   ├── package.json
│   ├── tsconfig.json
│   └── vitest.config.ts
└── frontend/
    ├── src/
    │   ├── components/         # UI reutilizable (Button, Modal, Lightbox, PriceTag…)
    │   ├── config/             # env de Vite, constantes, rutas de la API
    │   ├── context/            # AuthContext
    │   ├── features/           # módulos por dominio: projects, services, contact, auth, messages, site-config
    │   ├── hooks/              # hooks genéricos (useDebounce, useMediaQuery…)
    │   ├── layouts/            # PublicLayout, AdminLayout
    │   ├── pages/              # componentes de página enlazados a rutas
    │   ├── routes/             # definición de rutas + ProtectedRoute
    │   ├── services/           # cliente HTTP (fetch wrapper) y llamadas a la API
    │   ├── types/              # SOLO tipos de UI (props, estados de vista)
    │   ├── utils/              # formatPrice, cloudinaryUrl, formatDate…
    │   ├── App.tsx
    │   ├── index.css           # Tailwind 4 + paleta GEOCON (@theme)
    │   └── main.tsx
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── tsconfig.json
    └── vite.config.ts
```

Reglas de estructura:
- **No existe** `backend/src/schemas/` ni `frontend/src/schemas/`: los esquemas están en `shared/src/schemas/`.
- **No existe** carpeta `uploads/` en ningún paquete.
- `frontend/src/types/` no duplica tipos de dominio; esos se importan de `@geocon/shared`.

### 2.1 Paquete `shared`

- Nombre: `@geocon/shared`. Se compila con `tsc` a `dist/` (ESM + `.d.ts`); su `package.json` expone `exports` → `dist/index.js`.
- En desarrollo, `npm run dev` ejecuta `tsc -w` de shared en paralelo con backend y frontend.
- Solo depende de `zod`. No puede importar nada de backend ni frontend.
- Convención: `projectCreateSchema` → `type ProjectCreateInput = z.infer<typeof projectCreateSchema>`.
- Los enums de dominio que use la API (`Role`, `MediaType`, `PriceType`, `MessageStatus`) se definen en shared como `z.enum([...])` con los **mismos valores** que en Prisma; un test del backend verifica que coincidan.

## 3. Modelo de datos (Prisma 6 + MySQL)

La definición vigente es [`backend/prisma/schema.prisma`](../backend/prisma/schema.prisma).

| Modelo | Contenido |
|---|---|
| `User` | Correo, hash, nombre, `role` (`SUPER_ADMIN` o `ADMIN`), `isActive`, `passwordChangedAt`. |
| `Category` | Lista única para proyectos y servicios; administrable desde el panel. |
| `Project` | Ficha del proyecto; `technicalSpecs` en `Json`. |
| `ProjectMedia` | `source` = `CLOUDINARY` (archivo subido, con `publicId`) o `EXTERNAL` (URL de YouTube/Vimeo). |
| `ServicePrice` | Servicio o ensayo; `priceType` `FIXED`, `FROM` o `QUOTE`. |
| `ContactMessage` | Respaldo de todo mensaje del formulario. |
| `SiteConfig` | Registro único (id = 1): textos, valores y cifras (`Json`), teléfonos, redes y correo receptor. |

Notas de diseño:
- Los campos `Json` (`technicalSpecs`, `highlights`, `values`) se validan con Zod (`shared/`) al escribir y al leer.
- Una categoría en uso no se puede borrar (`onDelete: Restrict`).
- El servicio borra primero en Cloudinary y luego en BD (solo `source = CLOUDINARY`).
- El `slug` de proyectos, categorías y servicios se genera siempre en el servicio desde el título/nombre (minúsculas, sin tildes ni `ñ`, con sufijo `-2`, `-3`… si colisiona); ninguna API lo acepta y no cambia al editar. `Project` ya no tiene `summary`, `scope` ni `executedAt`: `description` es el único texto (las respuestas traen `excerpt`, ~160 caracteres calculados de la descripción), `location` es obligatoria y el período va en `startDate` (obligatoria), `isOngoing` y `endDate` como texto `AAAA-MM`; `isOngoing` ⇒ `endDate = null`, si no `endDate ≥ startDate`. Publicar (`isPublished = true` por POST, PUT o PATCH) exige ≥ 1 `ProjectMedia` (400) y no se puede borrar el último medio de un proyecto publicado (400). `Project.sortOrder` no se usa todavía: el listado va por `id` descendente. Si se elimina la portada, pasa al primer medio restante.
- Solo un medio por proyecto con `isCover = true` (transacción en el servicio).
- `price` es `Decimal`; se serializa a `number`. `FIXED|FROM ⇒ price > 0`, `QUOTE ⇒ price = null`.
- `serviceInterest` guarda el texto del servicio, no una FK.
- `passwordChangedAt` invalida las sesiones emitidas antes de cambiar o restablecer la contraseña.
- El seed es repetible y no pisa lo editado en el panel: crea el `SUPER_ADMIN` solo si no hay uno, `SiteConfig` solo si no existe y las categorías y servicios solo si no hay categorías.

## 4. API REST

- Prefijo: `/api`. JSON en todas las respuestas.
- Éxito: `{ "data": ... }` y, en listados, `{ "data": [...], "meta": { "page", "limit", "total", "totalPages" } }`.
- Error: `{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details"?: [...] } }`.
- Códigos: 200, 201, 204, 400 (validación), 401 (sin token / inválido), 403, 404, 409 (nombre duplicado), 413 (archivo grande), 415 (tipo no permitido), 429 (rate limit), 500.

### 4.1 Públicos

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/health` | Estado del servicio y de la BD. |
| GET | `/api/site-config` | Configuración pública (excluye `contactRecipientEmail`). |
| GET | `/api/categories` | Categorías activas. |
| GET | `/api/projects` | Proyectos publicados de categorías activas, más recientes primero. Query: `category` (slug), `featured`, `search` (título), `page`, `limit` (por defecto 12, máx. 50). Cada ítem trae `cover` (portada o primer medio). |
| GET | `/api/projects/:slug` | Detalle publicado con `technicalSpecs` validada (si el JSON está dañado se entrega `[]`) y medios ordenados. 404 si no está publicado. Los medios nunca exponen `publicId`. |
| GET | `/api/services` | Servicios activos (de categorías activas) ordenados por `category`, `sortOrder`. Query: `category` (slug), `search`. |
| POST | `/api/contact` | Envía mensaje. Rate limit (5 / 15 min por IP) + honeypot. → 201 |
| POST | `/api/auth/login` | `{ email, password }` → `{ data: user }` y cookie de sesión. Rate limit (10 / 15 min por IP). |

### 4.2 Administración (requieren la cookie de sesión)

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/auth/me` | Usuario autenticado. |
| POST | `/api/auth/logout` | Borra la cookie. → 204 |
| PATCH | `/api/auth/me` | Editar el propio perfil (`name`, `email`, `currentPassword`). Cambiar el correo exige `currentPassword` (400 si falta o es incorrecta; 409 si el correo ya existe). La sesión no se reemite: el JWT solo lleva `sub` y `pca`. Devuelve el usuario. |
| PUT | `/api/auth/password` | Cambiar la contraseña propia (`currentPassword`, `newPassword`). |
| GET | `/api/admin/users` | Lista de usuarios. |
| POST | `/api/admin/users` | Crear usuario `ADMIN` (nunca `SUPER_ADMIN`). → 201 |
| PATCH | `/api/admin/users/:id` | Activar/desactivar un `ADMIN`. Solo `SUPER_ADMIN`. |
| PUT | `/api/admin/users/:id/password` | Restablecer la contraseña de un `ADMIN`. Solo `SUPER_ADMIN`. |
| GET / POST | `/api/admin/categories` | Listar y crear categorías. |
| PUT / DELETE | `/api/admin/categories/:id` | Editar o activar/desactivar (el `slug` no cambia); eliminar solo si no está en uso (409). |
| PUT | `/api/admin/categories/order` | `{ "ids": [...] }` reordenar. → 204 |
| GET | `/api/admin/dashboard` | Conteos: mensajes nuevos, proyectos, servicios y categorías: `newMessages`, `publishedProjects`, `draftProjects`, `activeServices`, `categories`. |
| GET | `/api/admin/projects` | Todos los proyectos. Query: `search` (título), `category` (slug), `status` (`published` / `draft`), `featured`, `page`, `limit`. |
| POST | `/api/admin/projects` | Crear proyecto. → 201 |
| GET | `/api/admin/projects/:id` | Detalle (incluye borradores y medios). |
| PUT | `/api/admin/projects/:id` | Actualizar proyecto (reemplaza; `isPublished` e `isFeatured` obligatorios). |
| PATCH | `/api/admin/projects/:id` | `{ isPublished?, isFeatured? }`: acciones rápidas del listado. |
| DELETE | `/api/admin/projects/:id` | Borra medios en Cloudinary y luego el proyecto. → 204 |
| POST | `/api/admin/projects/:id/media` | `multipart/form-data`, campo `files` (1–10, máx. 1 video). Sube a Cloudinary y crea registros. → 201 |
| POST | `/api/admin/projects/:id/media/external` | `{ url }` de YouTube o Vimeo; se guarda la URL para incrustar (`/embed/…`, `player.vimeo.com/video/…`). → 201 |
| PATCH | `/api/admin/projects/:id/media/:mediaId` | `altText`, `caption`, `isCover: true` (solo se puede marcar, no quitar: la portada anterior se desmarca). |
| PUT | `/api/admin/projects/:id/media/order` | `{ "ids": [3, 1, 2] }`: deben ser todos los medios del proyecto (400 si no) → reasigna `sortOrder`. → 204 |
| DELETE | `/api/admin/projects/:id/media/:mediaId` | Borra en Cloudinary y en BD. → 204 |
| GET | `/api/admin/services` | Todos los servicios (activos e inactivos). Query: `category` (slug), `search`. |
| POST | `/api/admin/services` | Crear servicio. → 201 |
| PUT | `/api/admin/services/:id` | Actualizar servicio. |
| PUT | `/api/admin/services/order` | `{ "ids": [...] }` reordenar (los ids de una categoría). → 204 |
| DELETE | `/api/admin/services/:id` | Eliminar. → 204 |
| GET | `/api/admin/site-config` | Configuración completa. |
| PUT | `/api/admin/site-config` | Actualizar configuración. |
| GET | `/api/admin/messages` | Query: `status`, `search` (nombre o correo), `page`, `limit` (por defecto 20, máx. 50). Sin `status` devuelve la bandeja (`NEW` y `READ`, sin archivados). No expone IP ni navegador. |
| GET | `/api/admin/messages/:id` | Detalle; si estaba `NEW` pasa a `READ` y fija `readAt`. |
| PATCH | `/api/admin/messages/:id` | `{ status }`. `NEW` borra `readAt`. |
| DELETE | `/api/admin/messages/:id` | Eliminar. → 204 |

> Las rutas estáticas (`/order`, `/categories`) se registran **antes** que las dinámicas (`/:id`, `/:slug`).

## 5. Flujos

### 5.1 Autenticación (JWT en cookie `httpOnly`)

1. `POST /api/auth/login` → valida con `loginSchema` (shared).
2. Busca usuario activo por correo y compara con `bcryptjs`. Si falla → 401 genérico ("Credenciales inválidas").
3. Firma JWT HS256 con `JWT_SECRET` (≥ 32 caracteres), payload `{ sub, pca }` (`pca` = `passwordChangedAt` en ms, o 0), expiración `JWT_EXPIRES_IN` (`8h`). Actualiza `lastLoginAt`.
4. Lo entrega en una cookie `httpOnly`, `sameSite: 'lax'`, `secure` en producción. El frontend nunca lee el token: consulta `GET /api/auth/me`.
5. `requireAuth`: lee la cookie (`cookie-parser`), verifica el token, confirma que el usuario sigue activo y que `pca` coincide con `passwordChangedAt`, y adjunta `req.user` (el rol se lee de la BD). Cualquier fallo → 401.
6. `POST /api/auth/logout` borra la cookie. Un 401 en el frontend redirige a `/admin/login?next=<ruta>`.

**Permisos:** `ADMIN` gestiona todo el contenido, cambia su contraseña y crea otros `ADMIN`. Solo `SUPER_ADMIN` desactiva cuentas y restablece contraseñas. Nadie puede editar, desactivar ni eliminar al `SUPER_ADMIN` desde otra cuenta.

**Seguridad:** `helmet`; CORS estricto con `origin` = `CORS_ORIGIN` y `credentials: true`; `express-rate-limit` en login y contacto. `sameSite: 'lax'` mitiga CSRF y exige que frontend y API se publiquen bajo el mismo sitio. En desarrollo Vite hace proxy de `/api`.

### 5.2 Subida de medios a Cloudinary

```
Admin (FormData files[]) ─▶ requireAuth ─▶ multer.memoryStorage()
   ─▶ fileFilter (mimetype permitido) + limits (tamaño, nº archivos)
   ─▶ controller ─▶ mediaService.upload(projectId, files)
        checkFiles (middlewares/upload.ts): tipo real por firma del archivo (no por Content-Type),
          imágenes ≤ 10 MB, máx. 1 video → 415 / 413 / 400
        para cada archivo (services/cloudinaryService.ts):
          cloudinary.uploader.upload_stream({ folder: "<CLOUDINARY_FOLDER>/projects/<projectId>",
                                              resource_type: "image" | "video" }) ← buffer
          → { public_id, secure_url, width, height, duration, bytes, format }
        prisma.projectMedia.createMany(...)   (sortOrder al final; isCover si el proyecto no tenía portada)
        si falla la BD → cloudinary.destroy(public_ids subidos) (compensación)
   ─▶ 201 { data: ProjectMedia[] }
```

- Sin credenciales de Cloudinary la API arranca, pero subir o borrar medios responde 503. Un fallo de Cloudinary responde 502.
- Tipos permitidos: `image/jpeg`, `image/png`, `image/webp` (≤ 10 MB); `video/mp4`, `video/webm`, `video/quicktime` (≤ 50 MB). Máx. 10 archivos por petición y **1 solo video**. Los videos grandes pueden enlazarse por URL de YouTube/Vimeo (`source = EXTERNAL`), sin subirlos. Límite multer global = 50 MB; el límite por tipo se valida en `fileFilter`/servicio.
- Errores de multer: archivo mayor que 50 MB → 413 (`errorHandler`); tipo declarado no permitido → 415 (`fileFilter`); más de 10 archivos → 400. Las miniaturas de videos subidos se derivan de su URL (`.jpg`).
- **Nunca** se usa `diskStorage`, ni rutas temporales, ni carpeta `uploads/`.
- Borrado: `cloudinary.uploader.destroy(publicId, { resource_type })` antes de borrar el registro. Si Cloudinary devuelve `not found`, se continúa.
- Entrega: el frontend construye URLs con transformaciones (`f_auto,q_auto,w_<n>`) en `utils/cloudinaryUrl.ts`; para videos se usa `thumbnailUrl` como póster.
- Riesgo conocido: los buffers ocupan RAM del proceso; por eso el tope de 50 MB, 1 video y 10 archivos por petición. Si en el futuro se necesitan videos más grandes, migrar a subida firmada directa desde el navegador.

### 5.3 Formulario de contacto y correos

```
Visitante ─▶ POST /api/contact ─▶ rateLimit ─▶ validate(contactMessageSchema)
   ─▶ honeypot con valor → responder 201 sin guardar (silencioso)
   ─▶ contactService.create():
        1. prisma.contactMessage.create({ ..., emailSent: false, ipAddress, userAgent })
        2. mailService.sendContactNotification(message, siteConfig.contactRecipientEmail)
              ├─ OK   → update { emailSent: true }
              └─ Error→ update { emailError: <mensaje truncado> } + log
   ─▶ 201 { data: { id } }    (el visitante recibe éxito si el paso 1 funcionó)
```

- `services/mailService.ts` usa Resend si existe `RESEND_API_KEY`; si no, Nodemailer si existe `SMTP_HOST`; si no, registra un aviso y el mensaje queda con `emailError = "Correo no configurado"`.
- El correo a la empresa usa `replyTo` = email del visitante, asunto `Nuevo mensaje web: <asunto|nombre>` y cuerpo HTML + texto plano con todos los campos. Todo valor del usuario se **escapa** antes de insertarlo en HTML.
- En `NODE_ENV=test` las pruebas simulan el envío con `vi.mock`.
- El honeypot es el campo `website`; `acceptsDataPolicy` debe ser `true` y no se almacena.

## 6. Capas del backend y convenciones

- `routes` → `middlewares` (auth, validate, upload) → `controllers` → `services` → Prisma / Cloudinary / mail.
- Controladores delgados: leen `req`, llaman al servicio, responden. Sin Prisma en controladores.
- Errores: los servicios lanzan `AppError` (y subclases `NotFoundError`, `ConflictError`, `UnauthorizedError`); un único `errorHandler` traduce `AppError`, `ZodError`, `MulterError` y errores Prisma conocidos (`P2002` → 409, `P2025` → 404). Nada de `try/catch` repetido en controladores: Express 5 ya captura los rechazos asíncronos.
- `config/env.ts` valida `process.env` con Zod al arrancar; si falta algo, el proceso termina con un mensaje claro.
- Seguridad: `helmet`, `cors` con `CORS_ORIGIN`, `express.json({ limit: "1mb" })`, `cookie-parser`, `express-rate-limit` en login y contacto, `trust proxy` configurable.
- Slugs generados en el servicio (`utils/slugify`) con sufijo numérico si hay colisión.

## 7. Frontend

- React Router con dos layouts: `PublicLayout` (header, footer, botón WhatsApp flotante) y `AdminLayout` (sidebar), y `ProtectedRoute` para `/admin/*`.
- Formularios con `react-hook-form` + `zodResolver` usando los esquemas de `@geocon/shared`.
- Panel de proyectos: `/admin/proyectos` (listado con filtros y acciones rápidas), `/admin/proyectos/nuevo` y `/admin/proyectos/:id` (formulario + galería; al crear se pasa a la edición para subir medios). Código en `features/projects/`.
- Datos remotos: cliente `fetch` tipado en `services/` + TanStack Query para caché e invalidación.
- `features/<dominio>/` agrupa componentes, hooks y llamadas específicas de cada dominio; `pages/` solo compone.
- Variables de entorno con prefijo `VITE_` (solo valores públicos). En desarrollo Vite hace *proxy* de `/api` → `http://localhost:4000`.

### 7.1 Identidad visual
Tipografía Archivo (Google Fonts, enlazada en `index.html`). Paleta (tokens en `frontend/src/index.css`): `navy` #0E2A5C, `steel` #236FA1, `accent` #F5820D, `surface` #F8FAFC, `metal` #94A3B8, `ink` #0F172A y blanco. Sobre el acento se usa texto `ink` (el blanco no alcanza contraste AA) y `metal` no se usa para texto.

### 7.2 SEO técnico
- `<title>` y `<meta name="description">` por página y proyecto (`hooks/usePageMeta`).
- Open Graph **general** y JSON-LD `LocalBusiness` en `index.html`; `usePageMeta` actualiza además `og:title` y `og:description` en el navegador. El Open Graph por proyecto queda fuera del MVP: los rastreadores de WhatsApp/Facebook no ejecutan JavaScript.
- URLs con `slug`, HTML semántico y `alt` en todas las imágenes.
- `public/robots.txt` excluye `/admin`. `sitemap.xml` lo generará el backend a partir de los proyectos publicados (junto con el módulo de proyectos), cuando haya dominio.

## 8. Variables de entorno

Las plantillas vigentes son `backend/.env.example`, `backend/.env.test.example` y `frontend/.env.example`. El backend carga `.env` (o `.env.test` con `NODE_ENV=test`) y lo valida en `config/env.ts`. Cloudinary es opcional para arrancar (sin él, los medios responden 503) y el correo también (sin él, los mensajes solo se guardan).

## 9. Pruebas

- **Vitest** en backend; `supertest` contra `app.ts` (sin `listen`).
- BD de pruebas MySQL separada, con nombre terminado en `_test` (si no, la suite se detiene). Antes de la suite se aplica `prisma migrate deploy`; cada archivo limpia las tablas que usa y los archivos corren en serie.
- Cloudinary y correo se mockean con `vi.mock`.
- Cobertura mínima esperada: auth (login OK/KO, ruta protegida), contacto (guarda aunque falle el correo, honeypot, validación), CRUD de proyectos/servicios, reglas de `priceType`, borrado de medios.
- Esquemas de `shared` con pruebas unitarias propias cuando tengan reglas (`refine`).

## 10. Scripts previstos en la raíz (se crean en fase 2)

| Script | Acción |
|---|---|
| `npm run dev` | `concurrently` → shared (`tsc -w`), backend (`tsx watch`), frontend (`vite`). |
| `npm run build` | shared → backend → frontend. |
| `npm run typecheck` | `tsc --noEmit` en los tres workspaces. |
| `npm run lint` | ESLint en los tres workspaces. |
| `npm run test` | Vitest del backend (y shared si aplica). |
| `npm run db:migrate` | `prisma migrate dev` en backend. |
| `npm run db:seed` | Seed de SUPER_ADMIN, SiteConfig, categorías y servicios. |
| `npm run db:studio` | Prisma Studio. |
