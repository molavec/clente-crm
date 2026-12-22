# Planificación Técnica: clentecrm, mini CRM (Kanban + Lista) con Nuxt, PostgreSQL y MCP

Este documento consolida la arquitectura, el alcance del MVP, el modelo de datos y los pasos de implementación inicial para construir un CRM mínimo con vistas **Kanban (tipo Trello)** y **Lista**, estilizado con **daisyUI**, impulsado por **PostgreSQL + Drizzle ORM** y operable tanto por humanos (UI / API REST) como por agentes de IA mediante **`@nuxtjs/mcp-toolkit`**.

---

## 1. Stack Tecnológico

* **Framework Fullstack:** Nuxt (con motor de servidor Nitro)
* **Estilos y Componentes UI:** Tailwind CSS v4 + daisyUI
* **Interactividad Drag & Drop:** [`vue-draggable-plus`](https://github.com/Alfred-Skyblue/vue-draggable-plus) (SortableJS para Vue 3)
* **Base de Datos y ORM:** PostgreSQL + Drizzle ORM (`postgres` driver + `drizzle-kit`)
* **Protocolo de Agentes IA:** `@nuxtjs/mcp-toolkit` + `zod`

---

## 2. Arquitectura y Flujo de Datos

El punto fuerte de esta arquitectura es que **Nitro centraliza la lógica de negocio** en una única capa de servicios (`server/utils/crm.service.ts`), evitando duplicación entre las interfaces visuales, integraciones externas y agentes de IA:

```text
┌───────────────────────────┐      ┌───────────────────────────┐
│   Frontend Nuxt (Vue 3)   │      │    Agentes IA / Clientes  │
│  (Kanban + Lista daisyUI) │      │ (Claude, Cursor, n8n, etc)│
└─────────────┬─────────────┘      └─────────────┬─────────────┘
              │ HTTP / REST                      │ MCP (HTTP/SSE)
              ▼                                  ▼
┌───────────────────────────┐      ┌───────────────────────────┐
│     server/api/...        │      │      server/mcp/...       │
│  (Endpoints REST Nitro)   │      │ (Tools, Resources, Auth)  │
└─────────────┬─────────────┘      └─────────────┬─────────────┘
              │                                  │
              └────────────────┬─────────────────┘
                               ▼
              ┌─────────────────────────────────┐
              │    server/utils/crm.service.ts  │
              │  (Lógica de negocio compartida) │
              └────────────────┬────────────────┘
                               ▼
              ┌─────────────────────────────────┐
              │    PostgreSQL + Drizzle ORM     │
              └─────────────────────────────────┘
```

---

## 3. Alcance del MVP

### Módulos Funcionales
1. **Gestión de Pipelines (Kanban):** Varios pipelines, cada uno con sus etapas configurables (nombre y orden; Ganado/Perdido fijas al final), columnas con conteo y drag & drop fluido usando indexación fraccionaria (`doublePrecision`) para evitar reordenamientos masivos en la base de datos.
2. **Vista de Lista:** Tabla responsiva sincronizada con el mismo estado del tablero para lectura rápida, ordenamiento y filtrado.
3. **Gestión de Empresas, Contactos y Deals:** Las empresas (`companies`) tienen su propia tabla; una empresa puede tener muchos contactos (`contacts.companyId`) y un deal puede tener **varios contactos** (tabla `deal_contacts`, muchos a muchos), uno marcado como **principal** (`is_primary`, como máximo uno por deal). Un deal puede existir sin contactos. La empresa de un deal es la de su contacto principal; un deal sin contactos no tiene empresa.
4. **Historial de Actividades:** Registro automático de eventos del sistema (creación, cambios de etapa, acciones de agentes MCP) en `activities`.
5. **Capa MCP Nativa:** Exposición de herramientas tipadas con Zod y recursos del pipeline protegidos por Bearer Token.
6. **Notas:** Notas de texto sobre deals, contactos y empresas en una sola tabla (`notes`), firmadas por su autor (`users`). Ver la iteración *Notas* en la sección 5.

### Decisiones Técnicas Clave
* **Indexación Fraccionaria:** Al mover una tarjeta entre dos elementos con posiciones $P_1$ y $P_2$, la nueva posición se calcula como $\frac{P_1 + P_2}{2}$. Esto garantiza que cada movimiento requiera un único `UPDATE` en PostgreSQL.
* **Optimistic UI:** El estado reactivo en Vue se actualiza inmediatamente al soltar una tarjeta antes de confirmar la petición `PATCH` al servidor.
* **Autenticación:** `/mcp` valida `Authorization: Bearer <TOKEN>` en el `middleware` de `defineMcpHandler` (`server/mcp/index.ts`): la clave fija `MCP_API_KEY` y, con login activo, tokens OAuth o claves personales. Ver Fase 5.

---

## 4. Estructura de Directorios

```text
clentecrm/
├── app/
│   ├── assets/css/main.css            # Tailwind v4 + daisyUI (temas, .fact-list, foco de inputs)
│   ├── components/                    # Agrupados por prefijo: deal/DealCard.vue → <DealCard>
│   │   ├── app/                       # AppBreadcrumbs, AppToaster, AppConfirmDialog, AppDrawer, AppAvatar
│   │   ├── company/                   # CompanyForm
│   │   ├── contact/                   # ContactForm, ContactLinkDrawer, ContactValues{Field,Input,List}
│   │   ├── deal/                      # DealKanban, DealTable, DealCard, DealDrawer, DealForm, DealStageBar,
│   │   │                              # DealActivity, DealContactItem, DealLinkDrawer
│   │   ├── detail/                    # DetailHeader, DetailFigures (encabezado de las fichas)
│   │   ├── icon/                      # IconStar, IconTrash, IconSettings
│   │   ├── inline/                    # InlineField, InlineSelect, InlineTags (edición en el lugar)
│   │   ├── settings/                  # SettingsSection, SettingsField (configuración general)
│   │   └── NotesPanel.vue
│   ├── composables/                   # Datos por recurso: useDeals, useContacts, useCompanies,
│   │                                  # usePipelines, useNotes (+ useToast, useConfirm, useDragScroll)
│   ├── layouts/default.vue            # Drawer con AppSidebar (riel + panel) + contenido
│   ├── pages/                         # deals/, contacts/, companies/, pipelines/[id].vue, settings/[group].vue
│   └── utils/                         # format.ts (dinero, fechas, iniciales), pipelines.ts
├── shared/
│   ├── types/crm.ts                   # Tipos compartidos frontend/servidor
│   └── utils/                         # names.ts, contact-values.ts, deal-options.ts (orígenes, tamaños, color de etapa)
├── server/
│   ├── database/
│   │   ├── schema.ts                  # pipelines, stages, companies, contacts, deals, deal_contacts,
│   │   │                              # activities, notes, users
│   │   ├── default-stages.ts          # Etapas con las que nace cada pipeline
│   │   ├── seed.ts                    # Pipeline principal + usuarios
│   │   └── migrations/                # Migraciones generadas por drizzle-kit (0000–0011)
│   ├── utils/
│   │   ├── db.ts                      # useDb(): conexión perezosa desde runtimeConfig
│   │   ├── users.ts                   # getCurrentUser(event) / getMcpUser() (único punto que resuelve al usuario)
│   │   ├── auth.service.ts            # Login: email/contraseña, Google, sesión
│   │   ├── oauth.service.ts           # OAuth 2.1 para clientes MCP y claves personales
│   │   ├── validation.ts              # Esquemas Zod compartidos (REST + MCP) y readBodyAs/routeParamsAs/queryAs
│   │   └── crm.service.ts             # Lógica de negocio (REST + MCP)
│   ├── api/                           # board, stages, users, pipelines, deals, contacts, companies
│   └── mcp/
│       ├── index.ts                   # Handler por defecto con middleware Bearer Token
│       ├── resources/pipeline.ts      # Pipelines con sus etapas e IDs
│       └── tools/                     # create-lead, companies-search, add-note, get-notes
├── docker-compose.yml                 # PostgreSQL local para desarrollo
├── drizzle.config.ts                  # Configuración de Drizzle Kit
├── nuxt.config.ts                     # Módulos y runtimeConfig
├── .env.example                       # Plantilla de variables de entorno (versionada)
└── .env                               # Variables de entorno locales (NO versionar)
```

---

## 5. Implementación por Fases

Cada fase deja algo funcionando y verificable antes de pasar a la siguiente. Estado al 2026-12-08:

| Fase | Objetivo | Entregable verificable | Estado |
|------|----------|------------------------|--------|
| 0 | Entorno local | `pnpm db:up` deja PostgreSQL sano | ✅ |
| 1 | Base de datos | Tablas creadas + etapas sembradas | ✅ Migraciones `0000`–`0016` aplicadas |
| 2 | Lógica de negocio + API REST | `curl /api/board` devuelve etapas con deals | ✅ Probada con datos reales |
| 3 | Interfaz (Kanban + Lista) | Arrastrar una tarjeta persiste tras recargar | ✅ Mover deals persiste (falta una prueba formal del arrastre en navegador) |
| 4 | Capa MCP | Un cliente MCP crea un lead y busca empresas con token | ✅ `create-lead` probado: el deal aparece en el tablero |
| — | Iteraciones: Notas, Vistas y CRUD, Contactos y empresas, Deal y varios contactos, Componentes, Pipelines, Sidebar y listados, Probabilidad por etapa, Simplificación | Ver abajo | ✅ |
| — | Configuración general | Cambiar moneda en `/settings/regional` cambia los montos tras recargar | ✅ Migración `0015_settings` |
| 5 | Autenticación | Login web opcional (email y Google) + OAuth 2.1 para clientes MCP | ✅ Migración `0016_auth`; flujo OAuth completo probado |
| 6 | Endurecimiento | Tests, CI, Dockerfile | ⬜ **Siguiente** |
| 7 | Iteraciones de producto | Ver Roadmap (sección 6) | 🟡 Parcial: drawer de detalle y recurso `pipeline-stages` hechos |

---

### Fase 0: Entorno Local ✅

**Objetivo:** PostgreSQL corriendo en Docker con configuración por variables de entorno.

Proyecto Nuxt ya inicializado (`nuxi init`). Requisito: Docker disponible en WSL (Docker Desktop → *Settings → Resources → WSL Integration*).

#### `docker-compose.yml` (PostgreSQL local)
```yaml
services:
  postgres:
    image: postgres:17-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: ${POSTGRES_USER:-postgres}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-postgres}
      POSTGRES_DB: ${POSTGRES_DB:-clentecrm}
    ports:
      - "${POSTGRES_PORT:-5432}:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U $${POSTGRES_USER} -d $${POSTGRES_DB}"]
      interval: 5s
      timeout: 5s
      retries: 10

volumes:
  pgdata:
```

#### Variables de entorno
`.env` se crea copiando la plantilla (`cp .env.example .env`); Docker Compose lee automáticamente el `.env` de la raíz para las variables `POSTGRES_*`.

#### `.env.example`
Plantilla versionada en git; cada desarrollador la copia a `.env` (que debe estar en `.gitignore`).
```env
# PostgreSQL (usado por docker-compose.yml)
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=clentecrm
POSTGRES_PORT=5432

# Conexión de la app y de drizzle-kit (debe coincidir con los valores de arriba)
DATABASE_URL=postgres://postgres:postgres@localhost:5432/clentecrm

# Token Bearer para clientes MCP (cámbialo fuera de desarrollo)
MCP_API_KEY=dev-secret-key
```

#### Scripts
```json
"db:up": "docker compose up -d --wait postgres",
"db:down": "docker compose down"
```

**Hecho cuando:** `pnpm db:up` termina con el contenedor en estado *healthy*.

---

### Fase 1: Base de Datos ✅

**Objetivo:** esquema Drizzle aplicado y etapas por defecto sembradas.

```bash
pnpm add drizzle-orm postgres          # ✅ instalado
pnpm add -D drizzle-kit dotenv tsx     # ✅ instalado
```

#### Esquema (`server/database/schema.ts`) ✅ (versión original; ver correcciones en *Pendientes de la fase*)
```ts
import { pgTable, uuid, text, integer, doublePrecision, timestamp } from 'drizzle-orm/pg-core'

export const stages = pgTable('stages', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  color: text('color').default('badge-neutral').notNull(),
  order: integer('order').notNull(),
})

export const companies = pgTable('companies', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull().unique(),
  website: text('website'),
  industry: text('industry'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const contacts = pgTable('contacts', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  email: text('email'),
  phone: text('phone'),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const deals = pgTable('deals', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: text('title').notNull(),
  value: integer('value').default(0).notNull(),
  stageId: uuid('stage_id').references(() => stages.id, { onDelete: 'cascade' }).notNull(),
  position: doublePrecision('position').notNull().default(1000),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// Contactos de un deal (PK deal_id + contact_id); índice único parcial: un principal por deal
export const dealContacts = pgTable('deal_contacts', {
  dealId: uuid('deal_id').references(() => deals.id, { onDelete: 'cascade' }).notNull(),
  contactId: uuid('contact_id').references(() => contacts.id, { onDelete: 'cascade' }).notNull(),
  isPrimary: boolean('is_primary').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const activities = pgTable('activities', {
  id: uuid('id').defaultRandom().primaryKey(),
  dealId: uuid('deal_id').references(() => deals.id, { onDelete: 'cascade' }).notNull(),
  type: text('type').default('note').notNull(), // 'note' | 'stage_change' | 'mcp_action'
  content: text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})
```

#### Conexión (`server/utils/db.ts`) ✅
```ts
// server/utils/db.ts
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from '../database/schema'

const client = postgres(process.env.DATABASE_URL!)
export const db = drizzle(client, { schema })
```

#### `drizzle.config.ts` ✅
Carga `.env` con `dotenv` porque `drizzle-kit` no lo lee por sí solo.

```ts
import 'dotenv/config'
import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  schema: './server/database/schema.ts',
  out: './server/database/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
})
```

#### Migraciones
Se usa el flujo `generate` + `migrate` (deja historial versionado); `db:push` solo para prototipar, sin mezclar ambos.

```json
"db:generate": "drizzle-kit generate",
"db:migrate": "drizzle-kit migrate",
"db:push": "drizzle-kit push",
"db:studio": "drizzle-kit studio",
"db:seed": "tsx --env-file=.env server/database/seed.ts"
```

#### Seed (`server/database/seed.ts`) ✅
Script independiente de Nuxt (crea y cierra su propia conexión) e idempotente:
- Si no hay pipelines, crea **Pipeline principal** con las etapas de `server/database/default-stages.ts` (Nuevo Lead, Contactado, Propuesta Enviada, Ganado, Perdido). Las mismas etapas usa "Nuevo pipeline".
- Crea el usuario por defecto (`DEFAULT_USER_EMAIL`) y el usuario de sistema **Agente MCP**.

Sin pipeline el tablero aparece vacío y `create-lead` no tiene `stageId` válidos.

#### Pendientes de la fase
- [x] Correcciones al esquema, con la migración `0000` regenerada (una sola migración inicial). `server/database/schema.ts` es la referencia; el bloque de arriba muestra la versión original:
  - `deals.stageId` con `onDelete: 'restrict'` (borrar una etapa con deals falla en vez de borrarlos).
  - Índices `deals(stage_id, position)`, `deal_contacts(contact_id)`, `deal_contacts(deal_id) WHERE is_primary` (único), `contacts(company_id)`, `activities(deal_id)`.
  - `updatedAt` con `$onUpdate(() => new Date())`.
  - Índice único sobre `lower(name)` en `companies`. `createDeal` usa `findOrCreateCompany`, que busca sin distinguir mayúsculas.
- [x] `pnpm db:migrate` y `pnpm db:seed`.

**Hecho cuando:** `pnpm db:studio` muestra las 5 tablas y las 5 etapas.

---

### Fase 2: Lógica de Negocio y API REST ✅

**Objetivo:** capa de servicios compartida y endpoints que usará la UI. El código es la referencia; aquí solo se resume.

```bash
pnpm add zod
```

| Archivo | Contenido |
|---------|-----------|
| `server/utils/db.ts` | `useDb()`: crea la conexión la primera vez, con `useRuntimeConfig().databaseUrl`. |
| `server/utils/validation.ts` | Esquemas Zod (`createDealShape`, `moveDealShape`). Las *shapes* las usa MCP como `inputSchema`; `z.object(shape)` las usa la API REST. |
| `server/utils/crm.service.ts` | `listStages`, `getBoardData`, `createDeal`, `moveDeal`, `searchCompanies`. |
| `server/api/board.get.ts` | `GET /api/board` |
| `server/api/deals/index.post.ts` | `POST /api/deals` (201) |
| `server/api/deals/move.patch.ts` | `PATCH /api/deals/move` |

Decisiones aplicadas:
- [x] Bodies validados con Zod (400 si son inválidos). Hoy con `readBodyAs` / `routeParamsAs` / `queryAs` (ver *Vistas y CRUD*).
- [x] `createDeal` y `moveDeal` en `db.transaction`; 404 si la etapa, el deal o el contacto no existen.
- [x] Posición al crear (o al mover sin `position`): `max(position) + 1000` de la etapa.
- [x] `moveDeal` solo registra actividad si cambia la etapa (`Etapa: A → B`) o hay nota; reordenar no ensucia el historial.
- [x] `searchCompanies` trae los contactos en una sola consulta (`inArray`).
- [x] Actividades marcadas como `mcp_action` cuando el origen es MCP.

**Hecho cuando:** `curl localhost:3000/api/board` devuelve las etapas con sus deals. ✅ Verificado (hoy acepta `?pipelineId=`).

---

### Fase 3: Interfaz Kanban + Lista ✅

**Objetivo:** tablero con drag & drop persistente y vista de tabla.

```bash
pnpm add vue-draggable-plus
pnpm add -D @tailwindcss/vite tailwindcss daisyui
```

Componentes con la convención de `AGENTS.md` (`<script setup lang="ts">`, orden script → template → style, `<style scoped>`):

| Archivo | Contenido |
|---------|-----------|
| `app/pages/deals/index.vue` | Tablero de un pipeline (`?pipeline=<id>`): alterna Kanban/Lista, persiste movimientos y abre el panel del deal (`?deal=<id>`). |
| `app/components/deal/DealKanban.vue` | Columnas con `<VueDraggable>`; calcula la posición fraccionaria en `@add` / `@update` y emite `move`. Espacio + arrastrar desplaza el tablero. |
| `app/components/deal/DealCard.vue` | Tarjeta: título, contacto principal · empresa, monto. |
| `app/components/deal/DealTable.vue` | Tabla con todos los deals y su etapa. |
| `app/pages/deals/new.vue` + `DealForm` | Alta de deal (reemplazó a `NewDealModal`). |
| `app/utils/format.ts` | `formatMoney`, `formatCompactMoney`, fechas relativas, `describeClose`, `initials`. |
| `shared/types/crm.ts` | Tipos compartidos (fechas como `string`, tal como llegan en JSON). |

> Nombres originales: `KanbanBoard.vue`, `DealsTable.vue`, `NewDealModal.vue` y la página en `app/app.vue`; se renombraron en la iteración *Componentes*.

Notas de `vue-draggable-plus`:
- Ejecuta su handler interno (que actualiza el `v-model`) **antes** del `@add` / `@update` del usuario, así que en ese momento `stage.deals` ya tiene el orden nuevo y se leen las posiciones vecinas directamente.
- `@remove` (columna origen) se ignora: el `@add` de la columna destino ya cubre el movimiento.
- No necesita `<ClientOnly>`: SortableJS se inicializa en `onMounted` y el paquete se importa sin errores en SSR.

Decisiones aplicadas:
- [x] Si el `PATCH` falla, se recarga el tablero (revierte el cambio optimista) y se muestra un `toast`.
- [x] Separado en componentes.
- [x] Montos con `Intl.NumberFormat`.

**Hecho cuando:** mover una tarjeta y recargar la página la mantiene en su nueva posición. ✅ Los movimientos persisten (falta una prueba formal del arrastre en navegador).

---

### Fase 4: Capa MCP ✅

**Objetivo:** agentes IA operan el CRM con las mismas funciones de servicio, protegidos por Bearer Token.

```bash
pnpm add -D @nuxtjs/mcp-toolkit
```

> `@nuxtjs/mcp-toolkit` (0.24) **no tiene `defineMcpMiddleware`**: la autenticación va en la opción `middleware` de `defineMcpHandler`, en `server/mcp/index.ts` (sobrescribe el handler por defecto `/mcp`). No requiere `experimental.asyncContext`, porque el middleware recibe el `event`.

| Archivo | Contenido |
|---------|-----------|
| `nuxt.config.ts` | Módulo `@nuxtjs/mcp-toolkit`; `mcp.name`, `version`, `description` e `instructions` para el agente. |
| `server/mcp/index.ts` | Middleware: `Authorization: Bearer <MCP_API_KEY>` comparado con `timingSafeEqual`; en producción falla si sigue `dev-secret-key`. |
| `server/mcp/resources/pipeline.ts` | Recurso `crm://pipeline/stages`: cada pipeline con sus etapas (`id`, `name`, `order`, `outcome`). |
| `server/mcp/tools/create-lead.ts` | Crea deal (+ contacto/empresa), con probabilidad, cierre, origen y etiquetas. Reutiliza `createDealShape`. El contacto queda como principal; el deal, sin responsable. |
| `server/mcp/tools/companies-search.ts` | Busca empresas por nombre o industria, con sus contactos. |

Verificado en un build de producción: sin token o con token incorrecto → 401; con token → lista `create-lead`, `companies-search` y el recurso; argumentos inválidos se rechazan antes de llegar a la base.

> En `nuxt dev`, los archivos nuevos dentro de `server/mcp/` se descubren al arrancar: tras crearlos, reinicia el servidor.

**Hecho cuando:** un cliente MCP (p. ej. Claude) con el token lee las etapas, busca una empresa y crea un lead que aparece en el tablero. ✅ Verificado con `create-lead`; las tools `add-note` y `get-notes` se agregaron en la iteración *Notas*.

---

### Iteración: Notas ✅

**Objetivo:** notas de texto sobre deals, contactos y empresas, asociadas al usuario que las creó.

**Modelo** (migración `0001`):
- `users`: `name`, `email` (único sin distinguir mayúsculas), `isSystem`. Sin login todavía: el usuario actual es `DEFAULT_USER_EMAIL` (lo crea `pnpm db:seed`). Las acciones MCP firman como el usuario de sistema **Agente MCP** (`mcp-agent@system.local`).
- `notes`: `content`, `authorId` → users, y **exactamente una** de `dealId` / `contactId` / `companyId` (CHECK `notes_single_target`). Las notas se borran junto con su deal, contacto o empresa (`cascade`).

**Reglas de lectura** (`listNotes` en `crm.service.ts`):
| Al cargar… | Se ven |
|---|---|
| Deal | Sus notas |
| Contacto | Sus notas + las de todos sus deals (indicando de qué deal viene cada una) |
| Empresa | Solo sus notas |

**API REST** (mismo patrón para `deals`, `contacts` y `companies`):
- `GET /api/{tipo}/:id` → detalle
- `GET /api/{tipo}/:id/notes` → notas según las reglas
- `POST /api/{tipo}/:id/notes` → `{ content }`; autor = `getCurrentUser()`

**MCP:** `add-note` (`targetType`, `targetId`, `content`) y `get-notes` (`targetType`, `targetId`).

**Interfaz:**
- `NotesPanel.vue`: componente reutilizable (lista + formulario; Ctrl+Enter guarda).
- Deal: panel lateral `DealDrawer.vue` al hacer clic en una tarjeta o fila; su estado vive en la URL (`/deals?deal=<id>`).
- Contacto y empresa: páginas `/contacts/:id` y `/companies/:id`; las filas de los listados enlazan al detalle.

---

### Iteración: Vistas y CRUD ✅

**Objetivo:** las vistas típicas de un CRM para deals, contactos y empresas, con navegación entre ellas.

| Ruta | Vista |
|---|---|
| `/deals` | Tablero Kanban / lista; clic en un deal abre el panel lateral (`?deal=<id>`) |
| `/deals/new` | Alta (`?contactId=` precarga el contacto principal; `?pipeline=` o `?stageId=` la etapa) |
| `/deals/:id` | Detalle: datos, contactos (uno principal), empresa, **historial de actividades** y notas |
| `/contacts`, `/contacts/new`, `/contacts/:id` | Listado, alta (`?companyId=`) y detalle |
| `/companies`, `/companies/new`, `/companies/:id` | Listado, alta y detalle |

Las fichas de deal, contacto y empresa se editan en línea (no hay páginas `/edit`).

**API REST:** `POST /api/contacts`, `POST /api/companies`, `PATCH` y `DELETE` en `/api/{deals,contacts,companies}/:id`, `GET /api/deals/:id/activities`, `GET /api/stages`, y los contactos de un deal: `POST /api/deals/:id/contacts`, `PATCH` (marcar principal) y `DELETE` en `/api/deals/:id/contacts/:contactId`.

**Eliminar:**
- Empresa → sus contactos quedan sin empresa.
- Contacto → deja de participar en sus deals (si era el principal, asciende el siguiente).
- Deal → se borran su historial y sus notas.
- Siempre con confirmación, que avisa qué se verá afectado.

**Navegación:**
- Migas de pan (`AppBreadcrumbs`) en todas las páginas de detalle, alta y edición.
- Enlaces cruzados entre deal ↔ contacto ↔ empresa.
- Accesos rápidos: "+ Deal" desde un contacto, "+ Contacto" desde una empresa.
- El sidebar marca la sección activa también en las subpáginas.

**Componentes:**
- `DealForm`, `ContactForm` y `CompanyForm` sirven para alta y edición.
- `DealActivity` (antes `ActivityTimeline`) muestra el historial del deal.
- `AppToaster` y `useToast` dan avisos globales.
- `AppConfirmDialog` (antes `ConfirmDialog`) y `useConfirm` dan confirmaciones globales.
- `NewDealModal` se reemplazó por la página `/deals/new`.

**Validación:**
- `readBodyAs` / `routeParamsAs` responden 400 con el primer error legible (p. ej. `email: Email inválido`).
- Los mensajes de Zod salen en español.
- Una empresa con nombre duplicado responde 409.
- El sitio web se normaliza (`acme.com` → `https://acme.com`).

---

### Iteración: Contactos y empresas ✅

**Objetivo:** datos de contacto más completos y edición más cómoda.

- **Nombre y apellidos** separados (migración `0004`); `contacts.name` es una columna generada. Se crea, edita y busca con el nombre completo:
  - al crear, la primera palabra es el nombre;
  - al editar en el encabezado, el reparto sigue a dónde cambió el texto (`resplitFullName` en `shared/utils/names.ts`);
  - la búsqueda es por palabras, sin importar mayúsculas ni tildes;
  - se capitaliza automáticamente.
- **Varios correos y teléfonos:**
  - Contactos (`0005`): `jsonb` con tipo (trabajo, personal…), mostrados como "valor (Tipo)".
  - Empresas (`0006`): `text[]` sin tipo.
  - `email` / `phone` son columnas generadas con el principal (el primero).
- **Empresa:** campo `size` (Personas), etiquetas arriba de los valores (`.fact-list`), "+" junto a la etiqueta y estrella para el principal. El basurero y la estrella aparecen solo al editar.

### Iteración: Deal y varios contactos ✅

**Objetivo:** ficha de deal completa, con datos reales y más de un contacto.

- **Campos nuevos** (`0007`): probabilidad, fecha estimada de cierre, responsable (`ownerId`), origen y etiquetas.
- **Varios contactos por deal** (`0008`): tabla `deal_contacts` con un principal (índice único parcial). La empresa del deal es la de su contacto principal. Al quitar o borrar el principal, asciende el siguiente.
- **Etapas de cierre** (`0009`): `stages.outcome` (`won` / `lost`), con botones Ganado/Perdido y barra de etapas en verde y rojo.
- **Ficha:** encabezado con cifras editables y cards separadas de Detalles, Contactos y Empresa. Se eliminó `/deals/:id/edit`.
- **Panel del tablero:** `DealDrawer`, versión compacta de la ficha que permite mover de etapa. "Abrir deal" cierra el panel antes de navegar.

### Iteración: Componentes y convenciones ✅

**Objetivo:** reducir duplicación y alinear el código con `AGENTS.md`.

- **Componentes** agrupados por prefijo en carpetas (ver sección 4). Componentes nuevos extraídos de código repetido: `AppDrawer`, `AppAvatar`, `DetailHeader`, `DetailFigures`, `DealContactItem`, `DealStageBar`, `IconStar` e `IconTrash`.
- **Composables de datos:** las páginas y componentes no llaman a `/api/...` directamente. Cada recurso tiene uno de carga (`useDeal`, `useBoard`, `usePipelineList`…) y otro de acciones (`useDeals()`, `usePipelines()`…).
- **`<script setup>`:** secciones con títulos, en el orden de `AGENTS.md`, y arrow functions.
- **Inputs:** sin el anillo de foco de daisyUI; el borde y un halo suave marcan el foco.
- **Nombre del proyecto:** clentecrm. En pantalla se muestra "Clente CRM"; la base de datos se llama `clentecrm`.

### Iteración: Pipelines ✅

**Objetivo:** varios embudos de venta, cada uno con sus etapas.

- **Modelo:**
  - Tabla `pipelines` y `stages.pipeline_id` (`0010`). Las etapas existentes pasaron al **Pipeline principal**.
  - Como máximo una etapa Ganado y una Perdido **por pipeline**.
  - Las etapas ya no guardan color (`0011`): Ganado es verde, Perdido rojo y las abiertas no tienen color propio (`stageBadgeClass` en `shared/utils/deal-options.ts`).
- **Reglas** (en `crm.service.ts`):
  - Las etapas de cierre van siempre al final y no se eliminan.
  - No se puede eliminar una etapa con deals ni la última etapa abierta.
  - No se puede eliminar un pipeline con deals ni el último que queda.
- **API REST:**
  - `GET/POST /api/pipelines`
  - `GET/PATCH/DELETE /api/pipelines/:id`
  - `POST /api/pipelines/:id/stages`
  - `PUT /api/pipelines/:id/stages/order`
  - `PATCH/DELETE /api/stages/:id`
  - `/api/board` y `/api/stages` aceptan `?pipelineId=`.
- **Interfaz:**
  - El panel de Deals del sidebar lista los pipelines, más "+", que crea uno con las etapas por defecto y abre su configuración.
  - El tablero muestra el nombre del pipeline y un ⚙ que abre `/pipelines/:id`.
  - En esa vista se renombra el pipeline y se agregan, renombran, eliminan y reordenan etapas arrastrándolas (`vue-draggable-plus`).
  - La ficha y el panel del deal usan las etapas de su pipeline.
- **MCP:** el recurso `pipeline-stages` lista cada pipeline con sus etapas.
- **Pendiente:** no hay interfaz para mover un deal a otro pipeline. La API lo permite moviéndolo a una etapa de ese pipeline.

### Iteración: Sidebar, tema y listados ✅

- **Sidebar riel + panel** (`AppSidebar`): riel de secciones y panel con pipelines (deals abiertos y valor), vistas y resumen; panel ocultable; tema claro/oscuro en cookie. Paleta "Verde Nuxt".
- **Listados, vistas y tablero:** filtros, orden por columna, columnas configurables, vistas guardadas, scroll superpuesto y colores de etapa en degradado. Detalle en `docs/plan-listados-y-tablero.md`.

### Iteración: Probabilidad por etapa ✅

- Cada etapa tiene su probabilidad de cierre (Ganado 100 y Perdido 0, fijas), editable en la configuración del pipeline.
- `deals.probability` es `null` mientras el deal hereda la de su etapa; la API devuelve la efectiva y `probabilityInherited`. Un valor puesto a mano se mantiene al mover el deal; vaciarlo en la ficha vuelve a heredar.

### Iteración: Simplificación ✅

Retrospectiva antes de la Fase 5 (revisión de reuso, simplificación, eficiencia y altitud), sin cambiar comportamiento:

- **Servicio:** `withTx` y tipo `Db`, `assertExists`, `notFound`/`conflict`, `logActivity`; orden de etapas en un solo UPDATE; fichas y notas con consultas en paralelo.
- **Tipos:** columnas tipadas con `$type` en el esquema (sin casts); `EntityRef`, `DealSummary`, `ActivityType`.
- **API y MCP:** fábricas `defineDeleteHandler` y `defineNote*Handler` (`server/utils/handlers.ts`); las tools usan `jsonResult` del toolkit; `MCP_AGENT` en `server/database/system-users.ts`.
- **Frontend:** `useAction` (acciones con busy, recarga y toast), utilidades (`formatShortDate`, `sumValues`, `queryString`, `boardPath`, `optionLabel`, `contactHref`), componentes `AppLinkDrawer`, `DealStageSelect`, `DealStageBadge` y `DealActivityTabs`; estilos de fichas en `main.css`.
- **Cierre de la revisión:**
  - El tablero se filtra sin copiarlo: `DealKanban`, `DealTable` y `DealBoardStats` reciben el predicado `matches` y ocultan lo que no cumple (en el tablero con `v-show`, así los índices del arrastre siguen alineados). Mover con filtros ya no recarga el tablero.
  - El color de etapa se calcula una vez, al cargar (`withStageColors` en `useBoard` y `useStages`, por pipeline); `ColoredStage` lleva `color`.
  - `BoardDeal.stage` (`StageRef`) viene del servidor; los filtros de etapa y estado lo leen directo. `useListFilters(resource, searchText)` devuelve `matches` y `filter` (`matchesRules` en `shared/utils/filters.ts`).
  - `GET /api/deals` (`listDealOptions`): lista liviana para `DealLinkDrawer`.
  - La cookie `board-collapsed` se guarda por pipeline, solo con lo que difiere de la regla por defecto, y se poda al cargar (etapas y pipelines que ya no existen).

### Iteración: Selector de período ✅

- `AppDateRangePicker` en el encabezado del tablero, a la izquierda del selector de vista: rangos típicos (hoy, esta semana, últimos 7/30/90 días, este mes, mes pasado, trimestre, año; próximos 30/90 días para el cierre) y **Personalizado**, que abre una columna con el calendario (Cally, estilado por daisyUI) y muestra el rango elegido como texto.
- Filtra por fecha de creación o de cierre estimado. Vive en la URL (`?range=`, `?from=&to=`, `?date=close`, ver `useDealDateRange`) y se combina con filtros y búsqueda en el tablero, la lista y las cifras. Lógica de rangos en `shared/utils/date-ranges.ts`.

---

### Iteración: Configuración general ✅

Ítem **Configuración** en el riel del sidebar, debajo de Tema, con su panel (grupos) y una página por grupo (`/settings/<grupo>`). Se guarda como objetos JSON (`jsonb`): uno global y uno por usuario. Todas las opciones aparecen en la UI; las aún no implementadas se muestran deshabilitadas con badge "Próximamente".

#### Datos (jsonb, un objeto completo por fila)
- Tabla nueva `app_settings`: `id text pk default 'global'` (una fila), `data jsonb $type<AppSettings>() default '{}'`, `updatedAt`, `updatedBy → users`.
- Columna nueva `users.preferences jsonb $type<UserPreferences>() default '{}'`.
- Tipos y valores por defecto con **zod** en `shared/utils/settings.ts` (`appSettingsSchema`, `userPreferencesSchema`, `DEFAULT_APP_SETTINGS`, `DEFAULT_USER_PREFERENCES`). Al leer: `schema.parse({ ...defaults, ...stored })` — así añadir una opción no requiere migración. Al escribir: `PATCH` con merge profundo por grupo.
- Migración con `db:generate` + `db:migrate`; el seed inserta la fila `global`.

#### Esquema de opciones (✅ = tiene efecto en esta iteración · 🔜 = visible y deshabilitada)
**Global (`app_settings.data`)**
- `organization`: `name` ✅ (marca del sidebar), `logoUrl` 🔜, `timezone` 🔜
- `regional`: `currency` ✅ (CLP/USD/EUR…, usada por `formatMoney`), `locale` ✅ (`es-CL`, `en-US`…, formato de números/fechas), `dateFormat` 🔜, `weekStart` ✅ (lunes/domingo, `AppDateRangePicker`), `language` 🔜 (es/en, i18n futuro)
- `deals`: `defaultPipelineId` ✅, `defaultStages` ✅ (nombre + probabilidad, usadas al crear pipeline), `defaultDateRange` ✅ (período inicial del tablero), `staleAfterDays` 🔜 (marcar deal estancado), `requireCloseDate` 🔜, `lostReasons` 🔜
- `contacts`: `requiredFields` 🔜, `duplicateCheck` 🔜 (email/teléfono)
- `mcp`: `enabled` 🔜, `agentName` 🔜, `allowedTools` 🔜
- `notifications`: `email` 🔜, `digest` 🔜 (diario/semanal)

**Por usuario (`users.preferences`)**
- `appearance`: `theme` ✅ (claro/oscuro/sistema; reemplaza a la cookie `theme`: el plugin `settings.ts` carga las preferencias en SSR y pone `data-theme`), `density` 🔜 (cómoda/compacta), `panelOpenByDefault` ✅ (valor inicial de la cookie `sidebar-panel`, ver `useSidebarPanel`)
- `language` 🔜, `timezone` 🔜 (sobrescriben los globales)
- `deals`: `defaultView` 🔜 (kanban/lista), `cardFields` 🔜

#### Backend
- `server/utils/settings.service.ts`: `getAppSettings`, `updateAppSettings(patch, user)`, `getUserPreferences(user)`, `updateUserPreferences(patch, user)`; usuario solo vía `getCurrentUser()`.
- Rutas: `GET/PATCH /api/settings`, `GET/PATCH /api/me/preferences` (`/api/me` pasa a `server/api/me/index.get.ts`), validadas con `readBodyAs` (esquema parcial).
- MCP: resource `settings` de solo lectura (moneda/locale para que el agente formatee montos) 🔜 tools de escritura.

#### Frontend
- Riel: ítem **Ajustes** (`IconSettings`; la etiqueta corta cabe en el riel, el panel se titula "Configuración") en `rail-bottom`, debajo de Tema; enlaza a `/settings/organization`. `SectionId` suma `'settings'` y el panel lista los grupos (Organización, Regional, Apariencia, Deals, Contactos, MCP, Notificaciones) con `NuxtLink`.
- Páginas: `app/pages/settings/[group].vue` que monta `SettingsForm` del grupo; componentes en `app/components/settings/` (`SettingsSection`, `SettingsField` con badge "Próximamente" y `disabled` para 🔜).
- Composables (`useSettings.ts`): `useSettingsLoad` / `usePreferencesLoad` (solo el plugin `app/plugins/settings.ts`), `useAppSettings` / `useUserPreferences` (lectura desde la caché con `useNuxtData`) y `useSettings()` (`update`, `updatePreferences`: la respuesta del PATCH reemplaza la caché). `/settings` redirige a `/settings/organization`.
- Consumir: `app/utils/format.ts` crea los `Intl.*Format` según `regional` (memorizados por locale+moneda, en un `shallowRef` para que las plantillas se repinten; `configureFormats` lo llama el plugin); `resolveDateRange` recibe `weekStart`; marca del sidebar; `useTheme` lee/escribe `preferences.appearance.theme`; creación de pipeline usa `defaultStages`; `useDealDateRange` usa `defaultDateRange`.

#### Verificación
- `pnpm db:generate && pnpm db:migrate`, `pnpm dev`: cambiar moneda a USD → montos del tablero, lista y sidebar cambian; cambiar nombre → marca del sidebar; recargar mantiene valores.
- Opciones 🔜 se ven deshabilitadas con badge.
- `PATCH` con valor inválido devuelve el mensaje legible de zod.
- Borrar una clave del jsonb a mano → la app usa el default.

---

### Fase 5: Autenticación ✅

Login **opcional**: sin `NUXT_PUBLIC_LOGIN_ENABLED=true` la app sigue siendo de un solo usuario (`DEFAULT_USER_EMAIL`) y `/mcp` usa la clave fija, como antes. Basado en la solución de teamspaces (nuxt-auth-utils + servidor OAuth propio), con hashes, canje atómico y refresh tokens.

#### 5A: Login web
- `nuxt-auth-utils`: sesión en cookie sellada con `NUXT_APP_SECRET` (30 días), `hashPassword`/`verifyPassword` (scrypt) y Google (`NUXT_OAUTH_GOOGLE_CLIENT_ID/SECRET`; el botón aparece solo si están).
- `users` (migración `0016_auth`): `passwordHash`, `googleSub` (único: Google se enlaza por `sub`, no solo por email), `disabledAt`, `lastLoginAt`.
- `getCurrentUser(event)` (`server/utils/users.ts`): sin login, el usuario por defecto; con login, el de la sesión si sigue activo (si no, borra la sesión y 401). Se resuelve una vez por petición.
- `server/middleware/auth.ts`: con login, toda `/api/**` pide sesión salvo `/api/auth/**`, `/api/_auth/**` (nuxt-auth-utils) y `/api/oauth/{register,token}`.
- Registro solo para `NUXT_LOGIN_ALLOWED_EMAILS` (`@dominio.cl` o emails). Google entra a cuentas existentes (las enlaza) y crea cuentas nuevas solo si el email está permitido. El seed pone `DEFAULT_USER_PASSWORD` al usuario por defecto si no tiene contraseña.
- Rutas: `POST /api/auth/{login,signup}`, `GET /api/auth/options`, `GET /auth/google`; salir con `DELETE /api/_auth/session` (`useUserSession().clear()`).
- UI: `app/middleware/auth.global.ts` (a `/login?redirect=…`), layout `auth`, páginas `/login` y `/signup`, menú **Cuenta** en el riel (nombre, email, cerrar sesión). Tras entrar o salir se recarga la app (`reloadNuxtApp`) para no dejar cachés de otro usuario.

#### 5B: OAuth 2.1 para clientes MCP
- Tablas `oauth_clients`, `oauth_codes` y `api_tokens` (tokens, códigos y secretos solo como hash sha256).
- `server/utils/oauth.service.ts`: registro dinámico (RFC 7591), PKCE S256, URIs de vuelta exactas (o loopback con cualquier puerto, RFC 8252), canje atómico del código (`UPDATE … WHERE used_at IS NULL RETURNING`), `resource` (RFC 8707), access token de 1 día y refresh token rotativo de 90 días, claves personales sin vencimiento.
- Metadatos: `/.well-known/oauth-authorization-server` y `/.well-known/oauth-protected-resource` (también con `/mcp` al final). Se quitan los 404 que registra `@nuxtjs/mcp-toolkit` en esas rutas (hook `nitro:config` en `nuxt.config.ts`).
- Endpoints: `POST /api/oauth/register`, `GET/POST /api/oauth/authorize` (con sesión), `POST /api/oauth/token` (formulario o JSON; Basic o `client_secret_post`). Consentimiento en `/oauth/authorize`.
- `/mcp`: con login acepta tokens OAuth y claves personales (a nombre de su dueño, en `event.context.mcpUser`) y la clave fija si está configurada (a nombre de "Agente MCP"); sin token, 401 con `WWW-Authenticate: Bearer resource_metadata=…`. CORS para clientes de navegador (`server/middleware/cors.ts`).
- Las herramientas leen al usuario con `getMcpUser()` (`useEvent()`, `nitro.experimental.asyncContext`): `add-note` firma con él y `create-lead` lo deja como responsable.
- Configuración → **Agentes IA y API** (antes "Agentes IA (MCP)"): URL del servidor, conexiones (OAuth y claves) con último uso, revocar y crear clave personal (se muestra una vez).

#### Verificación
- Sin login: páginas 200, `/mcp` con `MCP_API_KEY`, `/login` redirige al inicio, metadatos OAuth 404.
- Con login (build de producción): `/api/board` 401 sin sesión; signup fuera de la lista 403; login, logout y usuario desactivado; hash del seed compatible con el login.
- Flujo OAuth completo: metadatos → registro → consentimiento → canje con PKCE (verifier malo y reuso del código: `invalid_grant`) → `tools/list` → refresh (el token viejo deja de valer) → `add-note` firmada por la persona → revocar → 401.
- Pendiente: probar con un cliente real (`claude mcp add --transport http clentecrm <origen>/mcp`) y con credenciales de Google.

---

### Iteración: API para n8n, Make y scripts ✅

Las claves personales sirven también para la API REST. Docs publicadas: `landing/content/docs/` (despliegue → agentes IA; desarrolladores → API REST).

- **Alcance en las claves:** `api_tokens.scope` guarda `mcp`, `api` o ambos (texto separado por espacios, sin migración); las existentes siguen siendo solo MCP. Constantes en `shared/utils/api-scopes.ts`. Selector al crear la clave en Configuración.
- **Bearer en `/api/**`:** `getCurrentUser` acepta, sin sesión, una clave con alcance `api` (`resolveBearer(token, scope)`). Los tokens OAuth y las claves solo MCP no sirven ahí, ni las solo API en `/mcp`.
- **`SESSION_ONLY_API`** (`server/utils/api-access.ts`): rutas que nunca aceptan Bearer (`/api/me/connections`, `/api/me/password`, `/api/settings`, `/api/oauth/authorize`). Constante del código, no variable de entorno.
- **Referencia pública:** `/api/docs` (visor Scalar desde CDN) y `/api/openapi.json`, generada en `server/utils/openapi.ts` desde los esquemas Zod. Se descartó `defineRouteMeta` (Nitro lo lee al compilar y no admite esquemas importados) y `@scalar/nuxt` (Nitro ya trae visor propio). Cubre deals, contactos, empresas, notas, pipelines, etapas, vistas y adjuntos; no el tablero, usuarios, configuración ni `/api/me/*`.
- **`pnpm check:openapi`:** con el servidor en marcha, falla si falta o sobra una ruta de un recurso documentado.
- **Verificación:** local y en Vercel con clave solo API, solo MCP y ambas; rutas solo de sesión (401); escrituras; revocación. Los esquemas de respuesta se compararon con respuestas reales.
- Pendiente de verificar: el modo `s3` de `POST /api/attachments/presign` (sin bucket local) y un flujo real en Make.

---

### Fase 6: Endurecimiento ⬜

- [ ] Tests del servicio contra una base de prueba (servicio `postgres-test` en el compose).
- [ ] ESLint + CI.
- [ ] **CI de la referencia de la API:** correr `pnpm check:openapi` en CI (levantar la app contra la base de prueba y ejecutar el script) para que no dependa de acordarse. Falla si una ruta de un recurso documentado no está en `ENDPOINTS` en `server/utils/openapi.ts`.
- [ ] **Tests de claves y alcances:** probar con la base de prueba que (a) una clave `api` entra en `/api/**` y no en `/mcp`, (b) una `mcp` al revés, (c) ninguna entra en `SESSION_ONLY_API`, (d) una clave revocada o de un usuario desactivado da 401. Hoy solo se probó a mano.
- [ ] Renumerado de posiciones cuando la diferencia entre vecinas sea muy pequeña (límite de precisión de la indexación fraccionaria).
- [x] `Dockerfile` multi-etapa de la app (build + `.output/server/index.mjs`), compose de despliegue en `deploy/`; migraciones y datos iniciales al arrancar (`server/plugins/bootstrap.ts`, `NUXT_AUTO_MIGRATE`), `/api/health`.
- [x] Imagen en GHCR (`.github/workflows/docker.yml`, amd64 + arm64).
- [x] README con el flujo de arranque (Docker primero).

---

## 6. Roadmap de Próximas Iteraciones (Fase 7)

- [x] **Drawer de Detalle:** panel lateral (`DealDrawer`) con datos, etapas, contactos, actividad y notas. La creación se hace en `/deals/new` y la edición en la ficha del deal.
- [ ] **Ampliación de Tools MCP:**
  - `deals-search`: Filtrar oportunidades por palabra clave, monto o etapa.
  - `contacts-search`: Buscar contactos por nombre, email o empresa y devolver sus UUIDs (y su empresa) para que el agente pueda reutilizar un contacto existente vía `contactId` al crear deals.
  - `deals-move-stage`: Permitir al agente IA mover tarjetas y dejar notas de seguimiento.
  - [x] `pipeline-stages` (Resource): expone los pipelines con los UUIDs de sus etapas.
- [ ] **Mover un deal a otro pipeline** desde la ficha.
- [ ] **Webhooks de salida** (idea, sin decidir): avisar a n8n, Make u otros cuando pasa algo (deal creado, movido de etapa, nota agregada), para no consultar la API cada pocos minutos. Requiere su propio plan: eventos, URL y secreto por webhook (guardado como hash o cifrado), firma HMAC de cada envío, reintentos y registro de entregas, pantalla en Configuración, y cómo funciona en Vercel (sin procesos de fondo; hay que enviar dentro de la petición o con una cola/cron).
- [ ] **Visor de la API sin CDN:** `/api/docs` carga Scalar desde jsDelivr (`apiDocsHtml` en `server/utils/openapi.ts`), así que en una red sin internet queda en blanco (la spec sí funciona). Opciones: fijar la versión en la URL del CDN (mínimo) o instalar `@scalar/api-reference` y servirlo desde la app.
- [ ] **Historial de cambios** de campos (tabla `activities`), pospuesto.
- [ ] **Filtros y Búsqueda Global:** Barra superior reactiva compartida entre el tablero Kanban y la vista de lista.