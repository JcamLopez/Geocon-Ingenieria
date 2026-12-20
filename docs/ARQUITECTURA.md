# Arquitectura técnica

> Versión 0.1 · Fase 1 (documentación) · Complementa a [PRD.md](./PRD.md)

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
│   │   ├── schemas/            # esquemas Zod por dominio (auth, project, media, service, contact, siteConfig, common)
│   │   ├── types/              # tipos derivados (z.infer) y DTOs de respuesta
│   │   └── index.ts            # barrel de exportación
│   ├── package.json            # "@geocon/shared"
│   └── tsconfig.json
├── backend/
│   ├── prisma/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── config/             # env (validado con Zod), prisma client, cloudinary, mailer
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
    │   ├── context/            # AuthContext, SiteConfigContext
    │   ├── features/           # módulos por dominio: projects, services, contact, auth, messages, site-config
    │   ├── hooks/              # hooks genéricos (useDebounce, useMediaQuery…)
    │   ├── layouts/            # PublicLayout, AdminLayout
    │   ├── pages/              # componentes de página enlazados a rutas
    │   ├── routes/             # definición de rutas + ProtectedRoute
    │   ├── services/           # cliente HTTP (fetch wrapper) y llamadas a la API
    │   ├── types/              # SOLO tipos de UI (props, estados de vista)
    │   ├── utils/              # formatPrice, cloudinaryUrl, formatDate…
    │   ├── App.tsx
    │   ├── index.css           # directivas Tailwind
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
- Los enums de dominio (`ProjectCategory`, `MediaType`, `PriceType`, `MessageStatus`) se definen en shared como `z.enum([...])` con los **mismos valores** que en Prisma; un test del backend verifica que coincidan.

## 3. Modelo de datos (Prisma + MySQL)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

enum Role {
  ADMIN
}

enum ProjectCategory {
  ESTUDIOS_GEOTECNICOS
  ENSAYOS_LABORATORIO
  PAVIMENTOS
  CONTROL_CALIDAD
  CIMENTACIONES
  ESTABILIDAD_TALUDES
  OTROS
}

enum MediaType {
  IMAGE
  VIDEO
}

enum PriceType {
  FIXED // precio exacto
  FROM  // "Desde $X"
  QUOTE // "Bajo cotización" (price = null)
}

enum MessageStatus {
  NEW
  READ
  ARCHIVED
}

model User {
  id           Int       @id @default(autoincrement())
  email        String    @unique @db.VarChar(191)
  passwordHash String    @db.VarChar(255)
  name         String    @db.VarChar(120)
  role         Role      @default(ADMIN)
  isActive     Boolean   @default(true)
  lastLoginAt  DateTime?
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt

  @@map("users")
}

model Project {
  id             Int             @id @default(autoincrement())
  title          String          @db.VarChar(200)
  slug           String          @unique @db.VarChar(191)
  category       ProjectCategory
  summary        String          @db.VarChar(300)
  description    String          @db.Text
  client         String?         @db.VarChar(150)
  location       String?         @db.VarChar(150)
  executedAt     DateTime?       @db.Date
  scope          String?         @db.Text
  /// Ficha técnica flexible: [{ "label": string, "value": string }] (validada con Zod)
  technicalSpecs Json?
  isPublished    Boolean         @default(false)
  isFeatured     Boolean         @default(false)
  sortOrder      Int             @default(0)
  createdAt      DateTime        @default(now())
  updatedAt      DateTime        @updatedAt

  media ProjectMedia[]

  @@index([isPublished, category])
  @@index([isPublished, isFeatured])
  @@map("projects")
}

model ProjectMedia {
  id           Int       @id @default(autoincrement())
  projectId    Int
  type         MediaType
  publicId     String    @unique @db.VarChar(255) // public_id de Cloudinary (para borrar/transformar)
  url          String    @db.VarChar(500)         // secure_url
  thumbnailUrl String?   @db.VarChar(500)         // poster para videos
  format       String?   @db.VarChar(20)
  width        Int?
  height       Int?
  durationSec  Float?
  bytes        Int?
  altText      String?   @db.VarChar(200)
  caption      String?   @db.VarChar(300)
  isCover      Boolean   @default(false)
  sortOrder    Int       @default(0)
  createdAt    DateTime  @default(now())

  project Project @relation(fields: [projectId], references: [id], onDelete: Cascade)

  @@index([projectId, sortOrder])
  @@map("project_media")
}

model ServicePrice {
  id          Int       @id @default(autoincrement())
  name        String    @db.VarChar(150)
  slug        String    @unique @db.VarChar(191)
  category    String    @db.VarChar(100)  // agrupación visual: "Ensayos de laboratorio", etc.
  description String?   @db.Text
  standard    String?   @db.VarChar(120)  // norma de referencia: "INV E-123", "ASTM D2487"
  unit        String?   @db.VarChar(60)   // "por muestra", "por sondeo", "global"
  priceType   PriceType @default(FIXED)
  price       Decimal?  @db.Decimal(12, 2) // obligatorio si FIXED/FROM; null si QUOTE
  currency    String    @default("COP") @db.VarChar(3)
  notes       String?   @db.VarChar(300)
  isActive    Boolean   @default(true)
  sortOrder   Int       @default(0)
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  @@index([isActive, category, sortOrder])
  @@map("service_prices")
}

model ContactMessage {
  id              Int           @id @default(autoincrement())
  name            String        @db.VarChar(120)
  email           String        @db.VarChar(191)
  phone           String?       @db.VarChar(30)
  company         String?       @db.VarChar(150)
  serviceInterest String?       @db.VarChar(150) // nombre del servicio al momento del envío
  subject         String?       @db.VarChar(200)
  message         String        @db.Text
  status          MessageStatus @default(NEW)
  emailSent       Boolean       @default(false)
  emailError      String?       @db.VarChar(500)
  ipAddress       String?       @db.VarChar(45)
  userAgent       String?       @db.VarChar(300)
  readAt          DateTime?
  createdAt       DateTime      @default(now())

  @@index([status, createdAt])
  @@map("contact_messages")
}

/// Registro único (id = 1). Se crea en el seed y solo se actualiza.
model SiteConfig {
  id                    Int      @id @default(1)
  companyName           String   @db.VarChar(150)
  heroTitle             String?  @db.VarChar(200)
  heroSubtitle          String?  @db.VarChar(300)
  valueProposition      String?  @db.Text
  /// Respaldo técnico: [{ "label": "Años de experiencia", "value": "15+" }, ...]
  highlights            Json?
  phone                 String?  @db.VarChar(30)
  whatsappNumber        String?  @db.VarChar(20)  // formato internacional sin "+": 573001234567
  whatsappMessage       String?  @db.VarChar(300)
  publicEmail           String?  @db.VarChar(191)
  contactRecipientEmail String   @db.VarChar(191) // destino de los correos del formulario
  address               String?  @db.VarChar(200)
  city                  String?  @db.VarChar(100)
  businessHours         String?  @db.VarChar(200)
  mapEmbedUrl           String?  @db.VarChar(1000)
  facebookUrl           String?  @db.VarChar(300)
  instagramUrl          String?  @db.VarChar(300)
  linkedinUrl           String?  @db.VarChar(300)
  youtubeUrl            String?  @db.VarChar(300)
  tiktokUrl             String?  @db.VarChar(300)
  pricesDisclaimer      String?  @db.VarChar(300)
  updatedAt             DateTime @updatedAt

  @@map("site_config")
}
```

Notas de diseño:
- `Json` (`technicalSpecs`, `highlights`) da flexibilidad sin tablas extra; su forma la garantiza Zod al escribir y al leer.
- `ProjectMedia` se borra en cascada en MySQL, pero **el servicio debe borrar primero los recursos en Cloudinary** (la BD no conoce Cloudinary).
- Solo un medio por proyecto con `isCover = true` (se garantiza en el servicio dentro de una transacción). Si no hay portada, se usa la primera imagen por `sortOrder`.
- `price` es `Decimal`; se serializa a `number` en las respuestas. Regla Zod: `FIXED|FROM ⇒ price > 0`, `QUOTE ⇒ price = null`.
- `serviceInterest` guarda el **texto** del servicio, no una FK, para que el mensaje conserve el contexto aunque el servicio se borre.
- Seed (`prisma/seed.ts`, fase 2): crea el admin a partir de `ADMIN_EMAIL`/`ADMIN_PASSWORD` y el registro `SiteConfig` inicial.

## 4. API REST

- Prefijo: `/api`. JSON en todas las respuestas.
- Éxito: `{ "data": ... }` y, en listados, `{ "data": [...], "meta": { "page", "limit", "total", "totalPages" } }`.
- Error: `{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details"?: [...] } }`.
- Códigos: 200, 201, 204, 400 (validación), 401 (sin token / inválido), 403, 404, 409 (slug duplicado), 413 (archivo grande), 415 (tipo no permitido), 429 (rate limit), 500.

### 4.1 Públicos

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/health` | Estado del servicio y de la BD. |
| GET | `/api/site-config` | Configuración pública (excluye `contactRecipientEmail`). |
| GET | `/api/projects` | Proyectos publicados. Query: `category`, `featured`, `page`, `limit`. Incluye portada. |
| GET | `/api/projects/categories` | Categorías con conteo de proyectos publicados. |
| GET | `/api/projects/:slug` | Detalle publicado con medios ordenados. 404 si no está publicado. |
| GET | `/api/services` | Servicios activos ordenados por `category`, `sortOrder`. |
| POST | `/api/contact` | Envía mensaje. Rate limit (5 / 15 min por IP) + honeypot. → 201 |
| POST | `/api/auth/login` | `{ email, password }` → `{ token, user }`. Rate limit (10 / 15 min por IP). |

### 4.2 Administración (requieren `Authorization: Bearer <token>`)

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/auth/me` | Usuario autenticado. |
| GET | `/api/admin/dashboard` | Conteos: mensajes nuevos, proyectos publicados/borradores, servicios activos. |
| GET | `/api/admin/projects` | Todos los proyectos. Query: `search`, `category`, `status`, `page`, `limit`. |
| POST | `/api/admin/projects` | Crear proyecto. → 201 |
| GET | `/api/admin/projects/:id` | Detalle (incluye borradores y medios). |
| PUT | `/api/admin/projects/:id` | Actualizar proyecto. |
| DELETE | `/api/admin/projects/:id` | Borra medios en Cloudinary y luego el proyecto. → 204 |
| POST | `/api/admin/projects/:id/media` | `multipart/form-data`, campo `files` (1–10). Sube a Cloudinary y crea registros. → 201 |
| PATCH | `/api/admin/projects/:id/media/:mediaId` | `altText`, `caption`, `isCover`. |
| PUT | `/api/admin/projects/:id/media/order` | `{ "ids": [3, 1, 2] }` → reasigna `sortOrder`. |
| DELETE | `/api/admin/projects/:id/media/:mediaId` | Borra en Cloudinary y en BD. → 204 |
| GET | `/api/admin/services` | Todos los servicios (activos e inactivos). |
| POST | `/api/admin/services` | Crear servicio. → 201 |
| PUT | `/api/admin/services/:id` | Actualizar servicio. |
| PUT | `/api/admin/services/order` | `{ "ids": [...] }` reordenar. |
| DELETE | `/api/admin/services/:id` | Eliminar. → 204 |
| GET | `/api/admin/site-config` | Configuración completa. |
| PUT | `/api/admin/site-config` | Actualizar configuración. |
| GET | `/api/admin/messages` | Query: `status`, `search`, `page`, `limit`. |
| GET | `/api/admin/messages/:id` | Detalle; si estaba `NEW` pasa a `READ` y fija `readAt`. |
| PATCH | `/api/admin/messages/:id` | `{ status }`. |
| DELETE | `/api/admin/messages/:id` | Eliminar. → 204 |

> Las rutas estáticas (`/order`, `/categories`) se registran **antes** que las dinámicas (`/:id`, `/:slug`).

## 5. Flujos

### 5.1 Autenticación (JWT)

1. `POST /api/auth/login` → valida con `loginSchema` (shared).
2. Busca usuario activo por email; compara con `bcrypt.compare`. Si falla → 401 genérico ("Credenciales inválidas"), sin revelar si el email existe.
3. Firma JWT HS256 con `JWT_SECRET` (≥ 32 caracteres), payload `{ sub: userId, role }`, expiración `JWT_EXPIRES_IN` (por defecto `8h`). Actualiza `lastLoginAt`.
4. El frontend guarda el token en `localStorage`, lo envía como `Authorization: Bearer` desde `services/http.ts` y lo expone vía `AuthContext`.
5. Middleware `requireAuth`: verifica firma y expiración, confirma que el usuario sigue activo y adjunta `req.user`. Cualquier fallo → 401.
6. En el frontend, una respuesta 401 limpia la sesión y redirige a `/admin/login?next=<ruta>`. Logout = borrar token (stateless).

Decisión: *Bearer* en cabecera en lugar de cookie para evitar CSRF y no condicionar el despliegue a un mismo dominio. Mitigación de XSS: React escapa por defecto, no se usa `dangerouslySetInnerHTML` con contenido editable, Helmet con CSP y expiración corta.

### 5.2 Subida de medios a Cloudinary

```
Admin (FormData files[]) ─▶ requireAuth ─▶ multer.memoryStorage()
   ─▶ fileFilter (mimetype permitido) + limits (tamaño, nº archivos)
   ─▶ controller ─▶ mediaService.upload(projectId, files)
        para cada archivo:
          cloudinary.uploader.upload_stream({ folder: "<CLOUDINARY_FOLDER>/projects/<projectId>",
                                              resource_type: "image" | "video" }) ← buffer
          → { public_id, secure_url, width, height, duration, bytes, format }
        prisma.projectMedia.createMany(...)   (sortOrder al final; isCover si el proyecto no tenía portada)
        si falla la BD → cloudinary.destroy(public_ids subidos) (compensación)
   ─▶ 201 { data: ProjectMedia[] }
```

- Tipos permitidos: `image/jpeg`, `image/png`, `image/webp` (≤ 10 MB); `video/mp4`, `video/webm`, `video/quicktime` (≤ 50 MB). Máx. 10 archivos por petición. Límite multer global = 50 MB; el límite por tipo se valida en `fileFilter`/servicio.
- Errores de multer se traducen a 413/415 en el `errorHandler`.
- **Nunca** se usa `diskStorage`, ni rutas temporales, ni carpeta `uploads/`.
- Borrado: `cloudinary.uploader.destroy(publicId, { resource_type })` antes de borrar el registro. Si Cloudinary devuelve `not found`, se continúa.
- Entrega: el frontend construye URLs con transformaciones (`f_auto,q_auto,w_<n>`) en `utils/cloudinaryUrl.ts`; para videos se usa `thumbnailUrl` como póster.
- Riesgo conocido: los buffers ocupan RAM del proceso; por eso el tope de 50 MB por video y 10 archivos por petición. Si en el futuro se necesitan videos más grandes, migrar a subida firmada directa desde el navegador.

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

- `mailService` expone una interfaz única con dos proveedores seleccionables por `MAIL_PROVIDER=resend|smtp` (Resend SDK o Nodemailer SMTP).
- El correo a la empresa usa `replyTo` = email del visitante, asunto `Nuevo mensaje web: <asunto|nombre>` y cuerpo HTML + texto plano con todos los campos. Todo valor del usuario se **escapa** antes de insertarlo en HTML.
- En `NODE_ENV=test` se usa un proveedor *mock* que no envía nada.

## 6. Capas del backend y convenciones

- `routes` → `middlewares` (auth, validate, upload) → `controllers` → `services` → Prisma / Cloudinary / mail.
- Controladores delgados: leen `req`, llaman al servicio, responden. Sin Prisma en controladores.
- Errores: los servicios lanzan `AppError` (y subclases `NotFoundError`, `ConflictError`, `UnauthorizedError`); un único `errorHandler` traduce `AppError`, `ZodError`, `MulterError` y errores Prisma conocidos (`P2002` → 409, `P2025` → 404). Nada de `try/catch` repetido en controladores: se usa `asyncHandler` (o Express 5).
- `config/env.ts` valida `process.env` con Zod al arrancar; si falta algo, el proceso termina con un mensaje claro.
- Seguridad: `helmet`, `cors` con `CORS_ORIGIN`, `express.json({ limit: "1mb" })`, `express-rate-limit` en login y contacto, `trust proxy` configurable.
- Slugs generados en el servicio (`utils/slugify`) con sufijo numérico si hay colisión.

## 7. Frontend

- React Router con dos layouts: `PublicLayout` (header, footer, botón WhatsApp flotante) y `AdminLayout` (sidebar), y `ProtectedRoute` para `/admin/*`.
- Formularios con `react-hook-form` + `zodResolver` usando los esquemas de `@geocon/shared` (propuesta a confirmar en fase 2).
- Datos remotos: cliente `fetch` tipado en `services/` (+ TanStack Query como propuesta a confirmar en fase 2 para caché e invalidación).
- `features/<dominio>/` agrupa componentes, hooks y llamadas específicas de cada dominio; `pages/` solo compone.
- Variables de entorno con prefijo `VITE_` (solo valores públicos). En desarrollo Vite hace *proxy* de `/api` → `http://localhost:4000`.

## 8. Variables de entorno

**backend/.env.example** (fase 2)

```
NODE_ENV=development
PORT=4000
CORS_ORIGIN=http://localhost:5173
DATABASE_URL="mysql://USER:PASSWORD@localhost:3306/lab_suelos"
JWT_SECRET=cambia-esto-por-un-secreto-de-32-caracteres-o-mas
JWT_EXPIRES_IN=8h
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=cambia-esto
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_FOLDER=lab-suelos
MAIL_PROVIDER=resend            # resend | smtp
MAIL_FROM="Sitio web <no-reply@example.com>"
RESEND_API_KEY=
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
```

**backend/.env.test.example**: igual, con `NODE_ENV=test`, `DATABASE_URL` apuntando a una BD separada (`lab_suelos_test`) y credenciales ficticias de Cloudinary/correo (se mockean).

**frontend/.env.example**

```
VITE_API_URL=/api
VITE_CLOUDINARY_CLOUD_NAME=
```

## 9. Pruebas

- **Vitest** en backend; `supertest` contra `app.ts` (sin `listen`).
- BD de pruebas MySQL separada; `prisma migrate reset --force` (solo con `.env.test`) antes de la suite y limpieza de tablas entre archivos.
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
| `npm run db:seed` | Seed de admin y SiteConfig. |
| `npm run db:studio` | Prisma Studio. |
