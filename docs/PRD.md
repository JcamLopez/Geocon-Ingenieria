# PRD — Sitio web autoadministrable para laboratorio de suelos

> Versión 0.1 · Fase 1 (documentación) · Estado: borrador para aprobación

## 1. Contexto y objetivo

La empresa es un laboratorio de suelos e ingeniería geotécnica. Necesita un sitio web propio que:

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
| **Administrador** | Personal de la empresa con credenciales. | Todo el panel `/admin`, protegido con JWT. |

- En el MVP existe **un solo rol** (`ADMIN`). Puede haber más de un usuario administrador, pero se crean mediante el *seed* o un script de consola, no desde la interfaz.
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
- **Filtro por categoría** (chips o pestañas) reflejado en la URL (`/proyectos?categoria=PAVIMENTOS`) para poder compartir el enlace.
- Paginación o "cargar más" (12 por página).
- Solo se muestran proyectos con `isPublished = true`.

### 3.3 Detalle de proyecto (`/proyectos/:slug`)
- **Ficha técnica**: cliente, ubicación, fecha de ejecución, categoría, alcance, y una lista flexible de pares *etiqueta / valor* (p. ej. "Número de sondeos: 12", "Profundidad máxima: 15 m", "Ensayos: granulometría, límites de Atterberg, CBR").
- **Descripción** del proyecto.
- **Galería** de fotos y videos (Cloudinary) con visor ampliado (lightbox), navegación con teclado y textos alternativos.
- Enlace a proyectos relacionados de la misma categoría (opcional si el tiempo lo permite; ver §7).

### 3.4 Servicios y precios (`/servicios`)
- Catálogo agrupado por categoría de servicio (p. ej. "Ensayos de laboratorio", "Estudios geotécnicos", "Control de calidad").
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

Todas las pantallas, salvo el login, requieren sesión válida (JWT). Si el token expira, se redirige al login conservando la ruta de destino.

### 4.1 Login (`/admin/login`)
- Correo y contraseña. Mensaje genérico ante credenciales inválidas.
- Límite de intentos por IP.

### 4.2 Escritorio (`/admin`)
- Resumen: mensajes nuevos sin leer, número de proyectos publicados/borradores, número de servicios activos. Accesos rápidos.

### 4.3 Proyectos (`/admin/proyectos`)
- Tabla con búsqueda por título, filtro por categoría y estado (publicado/borrador), indicador "destacado".
- **Crear / editar** (`/admin/proyectos/nuevo`, `/admin/proyectos/:id`): título, slug (autogenerado y editable), categoría, resumen, descripción, cliente, ubicación, fecha de ejecución, alcance, ficha técnica (filas etiqueta/valor añadibles y reordenables), publicado, destacado, orden.
- **Gestión de medios** dentro de la edición del proyecto:
  - Subir varias fotos/videos a la vez (arrastrar y soltar), con barra de progreso.
  - Tipos permitidos: JPG, PNG, WebP (≤ 10 MB) y MP4, WebM, MOV (≤ 50 MB). Máximo 10 archivos por envío.
  - Editar texto alternativo y leyenda, marcar portada, reordenar, eliminar (también se borra en Cloudinary).
- Eliminar proyecto con confirmación (borra sus medios en Cloudinary).

### 4.4 Servicios y precios (`/admin/servicios`)
- Tabla agrupada por categoría con orden manual y estado activo/inactivo.
- Crear / editar: nombre, categoría, descripción, norma de referencia, unidad, tipo de precio (`FIXED` / `FROM` / `QUOTE`), valor (obligatorio salvo en `QUOTE`), notas, activo, orden.
- Eliminar con confirmación.

### 4.5 Configuración del sitio (`/admin/configuracion`)
- **Contacto**: nombre de la empresa, teléfono, número de WhatsApp (formato internacional), mensaje predeterminado de WhatsApp, correo público, **correo receptor del formulario**, dirección, ciudad, horario, URL del mapa.
- **Redes sociales**: Facebook, Instagram, LinkedIn, YouTube, TikTok (cualquiera puede quedar vacía y entonces no se muestra).
- **Textos institucionales básicos**: título y subtítulo del hero, propuesta de valor, lista de respaldo técnico (cifras/credenciales), nota legal de precios.

### 4.6 Buzón de mensajes (`/admin/mensajes`)
- Lista paginada (más recientes primero) con filtro por estado: `NEW`, `READ`, `ARCHIVED`; búsqueda por nombre/correo.
- Indicador de si el correo de notificación se envió o falló.
- Detalle del mensaje (al abrirlo pasa a `READ`), acciones: marcar como no leído, archivar, eliminar, responder (abre `mailto:` / WhatsApp).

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
| `/admin/mensajes` | Buzón | Admin |
| `/admin/mensajes/:id` | Detalle de mensaje | Admin |

## 6. Requisitos no funcionales

- **Responsive** (mobile-first) con Tailwind CSS.
- **Rendimiento**: imágenes servidas por Cloudinary con transformaciones (`f_auto,q_auto`, anchos adaptados); carga diferida de galería; objetivo Lighthouse ≥ 85 en móvil.
- **SEO básico**: `<title>` y meta descripción por página, URLs amigables con slug, textos alternativos en imágenes.
- **Accesibilidad**: contraste AA, navegación con teclado en menús, formularios y lightbox, etiquetas en todos los campos.
- **Seguridad**: contraseñas con bcrypt, JWT con expiración, rate limiting en login y contacto, Helmet, CORS restringido, validación Zod en todas las entradas, ningún secreto en el frontend ni en el repositorio.
- **Idioma**: interfaz en español (Colombia). Código e identificadores en inglés.
- **Calidad**: pruebas con Vitest en backend (servicios y endpoints críticos: auth, contacto, CRUD) y TypeScript estricto en los tres paquetes.

## 7. Fuera de alcance (MVP)

- Docker, CI/CD y despliegue automatizado (se documentará el despliegue manual más adelante).
- Registro de usuarios, múltiples roles/permisos y gestión de usuarios desde la interfaz.
- Recuperación de contraseña por correo (en el MVP se restablece con script de consola).
- Portal de clientes, consulta de resultados de ensayos o descarga de informes.
- Cotizador automático, carrito o pagos en línea.
- Blog/noticias, multi-idioma, chat en vivo.
- Respuesta automática por correo al visitante (candidato para la siguiente fase).
- Categorías de proyecto administrables desde el panel (en el MVP son una lista fija; cambiarla requiere migración).
- Analítica propia (se puede añadir Google Analytics / Search Console por configuración posterior).
- Proyectos relacionados en el detalle (deseable, solo si sobra tiempo).
- Almacenamiento de archivos en el servidor: **todos** los medios viven en Cloudinary.

## 8. Supuestos y preguntas abiertas

1. **Categorías de proyecto** propuestas (confirmar con la empresa): Estudios geotécnicos, Ensayos de laboratorio, Pavimentos, Control de calidad de materiales, Cimentaciones, Estabilidad de taludes, Otros.
2. **Proveedor de correo**: Resend (recomendado por simplicidad) o SMTP con Nodemailer; el backend admite ambos por configuración.
3. **Moneda**: COP sin decimales en la visualización.
4. **Plan de Cloudinary**: el gratuito limita imágenes a 10 MB y videos a 100 MB; el MVP fija 50 MB para videos porque se procesan en memoria.
5. **Dominio y hosting**: por definir; no condicionan el MVP.
6. **Política de tratamiento de datos** (Ley 1581 de 2012): la empresa debe suministrar el texto o enlace.
