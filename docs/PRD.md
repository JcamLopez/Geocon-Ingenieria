# PRD — Sitio web autoadministrable de GEOCON Ingeniería y Arquitectura

> Versión 0.2 · Fase 2 (instalación y base de datos) · Estado: aprobado

## 1. Contexto y objetivo

**GEOCON INGENIERÍA Y ARQUITECTURA S.A.S** (Florencia, Caquetá, Colombia) es una empresa familiar de consultoría, diseños geotécnicos y arquitectura, con laboratorio de suelos, concretos y pavimentos. Necesita un sitio web propio que:

1. Comunique su propuesta de valor y respaldo técnico a clientes potenciales (constructoras, entidades públicas, ingenieros, particulares).
2. Muestre evidencia de experiencia mediante un portafolio de proyectos ejecutados con fotos y videos.
3. Publique un tarifario de servicios claro y actualizable.
4. Convierta visitas en contactos comerciales (formulario, WhatsApp, redes).
5. Pueda ser administrado por personal no técnico sin depender de un desarrollador (CMS a medida).

### Objetivos medibles del MVP

- El administrador puede publicar un proyecto con galería en menos de 5 minutos.
- El administrador puede cambiar un precio o un dato de contacto sin tocar código.
- El 100 % de los mensajes del formulario quedan guardados en la base de datos, aunque falle el envío del correo.
- El sitio público es usable en móvil (≥ 360 px de ancho) y escritorio.

## 2. Roles

| Rol | Descripción | Acceso |
|---|---|---|
| **Visitante** | Usuario anónimo del sitio público. | Ver contenido publicado, enviar formulario de contacto, abrir WhatsApp/redes. |
| **ADMIN** (cliente) | Personal de la empresa. | Todo el contenido del CMS; cambia su contraseña y puede crear otros `ADMIN`. |
| **SUPER_ADMIN** (desarrollador) | Cuenta creada por el *seed*. | Control total; además desactiva cuentas `ADMIN` y restablece sus contraseñas. |

- Ningún `ADMIN` puede editar, desactivar ni eliminar al `SUPER_ADMIN`, ni crear otro.
- No hay registro público de usuarios.

## 3. Alcance funcional — Parte pública

### 3.1 Inicio (`/`)
- **Hero**: título, subtítulo y llamado a la acción (botones "Ver servicios" y "Contáctanos / WhatsApp"). Textos editables desde Configuración del sitio.
- **Propuesta de valor**: bloque breve con los diferenciales de la empresa (texto editable).
- **Respaldo técnico**: cifras y credenciales (años de experiencia, proyectos ejecutados, normas que se aplican —p. ej. INV, ASTM, NTC—, acreditaciones). Lista editable desde Configuración del sitio.
- **Proyectos destacados**: hasta 6 proyectos con `isFeatured = true` y publicados, con imagen de portada, título, categoría y enlace a su ficha.
- **Servicios principales**: acceso rápido al tarifario.
- **Pie de página** común: datos de contacto, redes sociales, horario.

### 3.2 Portafolio de proyectos (`/proyectos`)
- Listado en tarjetas (portada, título, categoría, ubicación, año).
- **Filtro por categoría** (chips o pestañas) reflejado en la URL (`/proyectos?categoria=ensayos-en-suelos`) para poder compartir el enlace.
- Paginación o "cargar más" (12 por página).
- Solo se muestran proyectos con `isPublished = true`.

### 3.3 Detalle de proyecto (`/proyectos/:slug`)
- **Ficha técnica**: cliente, ubicación, período de ejecución ("Mar 2025 – Jun 2025" o "Mar 2025 – En ejecución"), categoría, y una lista flexible de pares *etiqueta / valor* (p. ej. "Número de sondeos: 12", "Profundidad máxima: 15 m", "Ensayos: granulometría, límites de Atterberg, CBR").
- **Descripción** del proyecto. En listados y SEO se usa un extracto automático de la descripción.
- **Galería** de fotos y videos (Cloudinary) con visor ampliado (lightbox), navegación con teclado y textos alternativos.
- Enlace a proyectos relacionados de la misma categoría (opcional si el tiempo lo permite; ver §7).

### 3.4 Servicios y precios (`/servicios`)
- Catálogo agrupado por categoría de servicio (p. ej. "Ensayos en Suelos", "Consultorías y Diseños").
- Cada servicio muestra: nombre, descripción corta, norma de referencia (opcional), unidad (p. ej. "por muestra") y precio con **tres modalidades**:
  - `FIXED` → "$ 85.000"
  - `FROM` → "Desde $ 1.200.000"
  - `QUOTE` → "Bajo cotización"
- Formato de moneda según configuración (por defecto COP, `es-CO`).
- Cada servicio tiene un botón "Solicitar / cotizar" que lleva al formulario de contacto con el servicio preseleccionado.
- Nota legal editable (p. ej. "Precios no incluyen IVA").

### 3.5 Contacto (`/contacto`)
- Formulario: nombre*, correo*, teléfono, empresa, servicio de interés (lista de servicios activos), asunto, mensaje*, aceptación de tratamiento de datos* (casilla).
- Validación en el cliente y en el servidor con el **mismo esquema Zod** (`shared/`).
- Al enviar: se guarda en MySQL **y** se envía correo a la empresa. Si el correo falla, el mensaje queda guardado y marcado `emailSent = false`; el visitante ve un mensaje de éxito igualmente.
- Protección anti-spam: campo *honeypot* oculto + límite de envíos por IP.
- Bloque con teléfono, correo, dirección, horario, mapa (iframe opcional), **botón de WhatsApp** (enlace `https://wa.me/<número>?text=<mensaje predeterminado>`) y enlaces a redes.
- **Botón flotante de WhatsApp** visible en todo el sitio público.

## 4. Alcance funcional — Panel de administración (`/admin`)

Todas las pantallas, salvo el login, requieren sesión válida (cookie `httpOnly`). Si la sesión expira, se redirige al login conservando la ruta de destino.

### 4.1 Login (`/admin/login`)
- Correo y contraseña. Mensaje genérico ante credenciales inválidas.
- Límite de intentos por IP.

### 4.2 Escritorio (`/admin`)
- Resumen: mensajes nuevos sin leer, número de proyectos publicados/borradores, número de servicios activos y de categorías. Accesos rápidos.

### 4.3 Proyectos (`/admin/proyectos`)
- Tabla con búsqueda por título, filtro por categoría y estado (publicado/borrador), indicador "destacado".
- **Crear / editar** (`/admin/proyectos/nuevo`, `/admin/proyectos/:id`): título, categoría, descripción (obligatoria), ubicación (obligatoria), cliente (opcional), fecha de inicio (mes y año, obligatoria), casilla "En ejecución" y fecha de fin (mes y año; obligatoria y no anterior al inicio salvo que esté en ejecución, en cuyo caso se oculta y se guarda vacía), ficha técnica opcional (0 o más filas etiqueta/valor añadibles y reordenables), publicado, destacado. El slug nunca se muestra: se genera solo al crear (también en categorías y servicios) y no cambia al editar.
- **Publicar exige al menos una foto o video**: un borrador puede guardarse sin medios, pero publicar (formulario o acción rápida) responde 400 "Agrega al menos una foto o video antes de publicar". Un proyecto publicado no puede perder su último medio: hay que pasarlo a borrador o subir otro antes. El listado va del más reciente al más antiguo (el orden manual queda fuera del MVP).
- **Gestión de medios** dentro de la edición del proyecto:
  - Subir varias fotos o un video a la vez con el selector de archivos, con indicador de carga (sin arrastrar y soltar ni barra de progreso).
  - Tipos permitidos: JPG, PNG, WebP (≤ 10 MB) y MP4, WebM, MOV (≤ 50 MB). Máximo 10 archivos y 1 video por envío.
  - Agregar videos por URL de YouTube o Vimeo.
  - Editar el texto alternativo (la leyenda solo existe en la API), marcar portada, reordenar, eliminar (también se borra en Cloudinary).
- Eliminar proyecto con confirmación (borra sus medios en Cloudinary).

### 4.4 Servicios y precios (`/admin/servicios`)
- Tabla agrupada por categoría con orden manual y estado activo/inactivo.
- Crear / editar: nombre, categoría, descripción, norma de referencia, unidad, tipo de precio (`FIXED` / `FROM` / `QUOTE`), valor (obligatorio salvo en `QUOTE`), notas, activo, orden.
- Eliminar con confirmación.

### 4.5 Configuración del sitio (`/admin/configuracion`)
- **Contacto**: nombre de la empresa, teléfono, número de WhatsApp (formato internacional), mensaje predeterminado de WhatsApp, correo público, **correo receptor del formulario**, dirección, ciudad, horario, URL del mapa.
- **Redes sociales**: Facebook, Instagram, LinkedIn, YouTube, TikTok (cualquiera puede quedar vacía y entonces no se muestra).
- **Textos institucionales**: título y subtítulo del hero, propuesta de valor, quiénes somos, misión, visión, valores, lista de respaldo técnico (cifras/credenciales), nota legal de precios.

### 4.6 Buzón de mensajes (`/admin/mensajes`)
- Lista paginada (más recientes primero) con filtro por estado: Todos (bandeja: `NEW` + `READ`), Sin leer, Leídos y Archivados; búsqueda por nombre/correo.
- Indicador de si el correo de notificación se envió o falló.
- Detalle del mensaje (al abrirlo pasa a `READ`), acciones: marcar como no leído, archivar, eliminar, responder (abre `mailto:` / WhatsApp).

### 4.7 Categorías (`/admin/categorias`)
- Crear, editar, ordenar y desactivar. Las usan proyectos y servicios; no se puede borrar una en uso.

### 4.8 Usuarios (`/admin/usuarios`)
- Crear usuarios `ADMIN`. Desactivar y restablecer contraseña (solo `SUPER_ADMIN`). Cambiar la contraseña propia y editar el propio nombre y correo (el correo exige la contraseña actual).

## 5. Mapa de pantallas

| Ruta | Pantalla | Acceso |
|---|---|---|
| `/` | Inicio | Público |
| `/proyectos` | Portafolio con filtros | Público |
| `/proyectos/:slug` | Detalle de proyecto | Público |
| `/servicios` | Servicios y precios | Público |
| `/contacto` | Contacto y redes | Público |
| `*` | 404 | Público |
| `/admin/login` | Login | Público |
| `/admin` | Escritorio | Admin |
| `/admin/proyectos` | Lista de proyectos | Admin |
| `/admin/proyectos/nuevo` | Crear proyecto | Admin |
| `/admin/proyectos/:id` | Editar proyecto + medios | Admin |
| `/admin/servicios` | Lista / edición de servicios | Admin |
| `/admin/configuracion` | Configuración del sitio | Admin |
| `/admin/categorias` | Categorías | Admin |
| `/admin/usuarios` | Usuarios y contraseña | Admin |
| `/admin/mensajes` | Buzón | Admin |
| `/admin/mensajes/:id` | Detalle de mensaje | Admin |

## 6. Checklist de requisitos

### Funcionales
- [ ] RF-01 Inicio con hero, propuesta de valor, respaldo técnico y destacados.
- [ ] RF-02 Quiénes somos, misión, visión y valores.
- [ ] RF-03 Portafolio con filtro por categoría y paginación.
- [ ] RF-04 Detalle de proyecto con ficha técnica y galería (fotos, videos y URL externa).
- [ ] RF-05 Servicios y precios agrupados por categoría.
- [ ] RF-06 Formulario de contacto: guarda en MySQL y envía correo (Resend o SMTP). *Backend listo (`POST /api/contact`); falta el formulario público en `/contacto`.*
- [ ] RF-07 WhatsApp y redes sociales.
- [x] RF-08 Login, `me`, logout y cambio de contraseña.
- [x] RF-09 Gestión de usuarios según rol.
- [x] RF-10 CRUD de categorías.
- [x] RF-11 CRUD de proyectos y medios.
- [x] RF-12 CRUD de servicios.
- [x] RF-13 Configuración del sitio.
- [x] RF-14 Buzón de mensajes y escritorio.

### No funcionales
- [ ] RNF-01 Mobile-first (≥ 360 px), tablet y escritorio.
- [ ] RNF-02 Imágenes con `f_auto,q_auto`, carga diferida y Lighthouse móvil ≥ 85.
- [ ] RNF-03 SEO: título y descripción por página, slugs, HTML semántico, `alt`.
- [ ] RNF-04 Open Graph general, `robots.txt`, `sitemap.xml` y JSON-LD `LocalBusiness`.
- [ ] RNF-05 Accesibilidad: contraste AA y navegación con teclado.
- [ ] RNF-06 Seguridad: cookie `httpOnly`, bcrypt, Helmet, CORS estricto, rate limiting, validación Zod.
- [x] RNF-07 Sin archivos en disco; imágenes ≤ 10 MB, videos ≤ 50 MB, 1 video por petición.
- [ ] RNF-08 Interfaz en español (es-CO), código en inglés.
- [ ] RNF-09 TypeScript estricto, ESLint, Prettier y pruebas Vitest.

## 7. Fuera de alcance (MVP)

- Docker, CI/CD y despliegue automatizado.
- Registro público y permisos granulares más allá de los dos roles.
- Recuperación de contraseña por correo (la restablece el `SUPER_ADMIN`).
- Portal de clientes, resultados de ensayos o descarga de informes.
- Cotizador automático, carrito o pagos en línea.
- Blog, multi-idioma, chat en vivo y respuesta automática al visitante.
- Open Graph por proyecto (requiere renderizado en servidor).
- Analítica propia y proyectos relacionados.
- Archivos en el servidor: todos los medios subidos viven en Cloudinary.

## 8. Datos iniciales y pendientes

- **Categorías:** Consultorías y Diseños, Ensayos en Concretos, Ensayos en Suelos, Caracterización de Agregados, Mezcla Asfáltica, Estudios de Suelos con Perforación, Ingeniería, Arquitectura y Patología (las tres últimas sin servicios).
- **Contacto:** 312 582 4848 (WhatsApp +57 312 582 4848) y 321 499 9793.
- [ ] Confirmar el correo receptor: `geoeconingenieriasas@gmail.com` (¿"geocon" o "geoecon"?).
- [ ] Redes sociales, dirección, horario, textos del hero y cifras de respaldo.
- [ ] Archivo del logo y detalle de servicios de Ingeniería, Arquitectura y Patología.
- [ ] Texto de tratamiento de datos (Ley 1581 de 2012).
- [ ] Dominio y hosting. Moneda: COP sin decimales.
