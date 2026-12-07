# Planificación Técnica: Mini CRM (Kanban + Lista) con Nuxt, PostgreSQL y MCP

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
1. **Gestión de Pipeline (Kanban):** Columnas configurables por etapa con conteo y drag & drop fluido usando indexación fraccionaria (`doublePrecision`) para evitar reordenamientos masivos en la base de datos.
2. **Vista de Lista:** Tabla responsiva sincronizada con el mismo estado del tablero para lectura rápida, ordenamiento y filtrado.
3. **Gestión de Empresas, Contactos y Deals:** Las empresas (`companies`) tienen su propia tabla; una empresa puede tener muchos contactos (`contacts.companyId`) y un contacto puede tener muchos deals (cada deal referencia como máximo a un contacto vía `deals.contactId`, que es **opcional**: un deal puede existir sin contacto). La empresa de un deal se obtiene a través de su contacto; un deal sin contacto no tiene empresa.
4. **Historial de Actividades:** Registro automático de eventos del sistema (creación, cambios de etapa, acciones de agentes MCP) en `activities`.
5. **Capa MCP Nativa:** Exposición de herramientas tipadas con Zod y recursos del pipeline protegidos por Bearer Token.
6. **Notas:** Notas de texto sobre deals, contactos y empresas en una sola tabla (`notes`), firmadas por su autor (`users`). Ver la iteración *Notas* en la sección 5.

### Decisiones Técnicas Clave
* **Indexación Fraccionaria:** Al mover una tarjeta entre dos elementos con posiciones $P_1$ y $P_2$, la nueva posición se calcula como $\frac{P_1 + P_2}{2}$. Esto garantiza que cada movimiento requiera un único `UPDATE` en PostgreSQL.
* **Optimistic UI:** El estado reactivo en Vue se actualiza inmediatamente al soltar una tarjeta antes de confirmar la petición `PATCH` al servidor.
* **Autenticación Unificada:** Uso de `runtimeConfig` y del `middleware` de `defineMcpHandler` en `server/mcp/index.ts` para validar headers `Authorization: Bearer <TOKEN>`.

---

## 4. Estructura de Directorios

```text
mini-crm/
├── app/
│   ├── assets/
│   │   └── css/
│   │       └── main.css               # Configuración Tailwind v4 + daisyUI
│   ├── components/
│   │   ├── KanbanBoard.vue            # Tablero con drag & drop (vue-draggable-plus)
│   │   ├── DealCard.vue               # Tarjeta de oportunidad
│   │   ├── DealsTable.vue             # Vista de lista
│   │   └── NewDealModal.vue           # Formulario de creación
│   ├── utils/
│   │   └── format.ts                  # formatMoney (Intl.NumberFormat)
│   └── app.vue                        # Interfaz dual (Kanban + Lista)
├── shared/
│   └── types/crm.ts                   # Tipos compartidos frontend/servidor
├── server/
│   ├── database/
│   │   ├── schema.ts                  # Esquema Drizzle (stages, companies, contacts, deals, activities)
│   │   ├── seed.ts                    # Script de seed (etapas por defecto)
│   │   └── migrations/                # Migraciones generadas por drizzle-kit
│   ├── utils/
│   │   ├── db.ts                      # useDb(): conexión perezosa desde runtimeConfig
│   │   ├── validation.ts              # Esquemas Zod compartidos (REST + MCP)
│   │   └── crm.service.ts             # Funciones CRUD y lógica del pipeline
│   ├── api/
│   │   ├── board.get.ts               # Obtiene etapas y deals ordenados
│   │   └── deals/
│   │       ├── index.post.ts          # Crea un deal (con contacto/empresa opcional)
│   │       └── move.patch.ts          # Actualiza etapa y posición fraccionaria
│   └── mcp/
│       ├── index.ts                   # Handler por defecto con middleware Bearer Token
│       ├── resources/
│       │   └── pipeline.ts            # Recurso con etapas activas e IDs
│       └── tools/
│           ├── create-lead.ts         # Tool para crear deal + contacto
│           └── companies-search.ts    # Tool para buscar empresas y sus contactos
├── docker-compose.yml                 # PostgreSQL local para desarrollo
├── drizzle.config.ts                  # Configuración de Drizzle Kit
├── nuxt.config.ts                     # Configuración de módulos y runtimeConfig
├── .env.example                       # Plantilla de variables de entorno (versionada)
└── .env                               # Variables de entorno locales (NO versionar)
```

---

## 5. Implementación por Fases

Cada fase deja algo funcionando y verificable antes de pasar a la siguiente. Estado al 2026-12-07:

| Fase | Objetivo | Entregable verificable | Estado |
|------|----------|------------------------|--------|
| 0 | Entorno local | `pnpm db:up` deja PostgreSQL sano | ✅ PostgreSQL arriba (puerto 5433) |
| 1 | Base de datos | Tablas creadas + etapas sembradas | ✅ Esquema corregido, migración `0000` aplicada y 5 etapas sembradas |
| 2 | Lógica de negocio + API REST | `curl /api/board` devuelve etapas con deals | 🟡 Implementada y validada · falta probar con base de datos |
| 3 | Interfaz (Kanban + Lista) | Arrastrar una tarjeta persiste tras recargar | 🟡 Implementada · falta probar con datos |
| 4 | Capa MCP | Un cliente MCP crea un lead y busca empresas con token | 🟡 Auth y descubrimiento verificados · falta probar con datos |
| 5 | Endurecimiento | Validación, auth REST, tests, Dockerfile | ⬜ |
| 6 | Iteraciones de producto | Ver Roadmap (sección 6) | ⬜ |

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
      POSTGRES_DB: ${POSTGRES_DB:-mini_crm}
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
POSTGRES_DB=mini_crm
POSTGRES_PORT=5432

# Conexión de la app y de drizzle-kit (debe coincidir con los valores de arriba)
DATABASE_URL=postgres://postgres:postgres@localhost:5432/mini_crm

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
pnpm add -D drizzle-kit dotenv tsx     # ✅ drizzle-kit, dotenv · ⬜ tsx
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
  contactId: uuid('contact_id').references(() => contacts.id, { onDelete: 'set null' }),
  position: doublePrecision('position').notNull().default(1000),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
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

#### Seed de etapas (`server/database/seed.ts`) ⬜
Script independiente de Nuxt (crea y cierra su propia conexión). Es idempotente: solo inserta las etapas si la tabla está vacía. Sin estas etapas el tablero aparece vacío y `create-lead` no tiene `stageId` válidos.

```ts
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { stages } from './schema'

const DEFAULT_STAGES = [
  { name: 'Nuevo Lead', color: 'badge-info', order: 1 },
  { name: 'Contactado', color: 'badge-primary', order: 2 },
  { name: 'Propuesta Enviada', color: 'badge-warning', order: 3 },
  { name: 'Ganado', color: 'badge-success', order: 4 },
  { name: 'Perdido', color: 'badge-error', order: 5 },
]

const client = postgres(process.env.DATABASE_URL!, { max: 1 })
const db = drizzle(client)

try {
  const existing = await db.select({ id: stages.id }).from(stages).limit(1)
  if (existing.length > 0) {
    console.log('Las etapas ya existen; seed omitido.')
  } else {
    await db.insert(stages).values(DEFAULT_STAGES)
    console.log(`Insertadas ${DEFAULT_STAGES.length} etapas.`)
  }
} finally {
  await client.end()
}
```

#### Pendientes de la fase
- [x] Correcciones al esquema, con la migración `0000` regenerada (una sola migración inicial). `server/database/schema.ts` es la referencia; el bloque de arriba muestra la versión original:
  - `deals.stageId` con `onDelete: 'restrict'` (borrar una etapa con deals falla en vez de borrarlos).
  - Índices `deals(stage_id, position)`, `deals(contact_id)`, `contacts(company_id)`, `activities(deal_id)`.
  - `updatedAt` con `$onUpdate(() => new Date())`.
  - Índice único sobre `lower(name)` en `companies`. `createDeal` usa `findOrCreateCompany`, que busca sin distinguir mayúsculas.
- [x] `pnpm db:migrate` y `pnpm db:seed`.

**Hecho cuando:** `pnpm db:studio` muestra las 5 tablas y las 5 etapas.

---

### Fase 2: Lógica de Negocio y API REST 🟡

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
- [x] Bodies validados con `readValidatedBody` + Zod (400 si son inválidos).
- [x] `createDeal` y `moveDeal` en `db.transaction`; 404 si la etapa, el deal o el contacto no existen.
- [x] Posición al crear (o al mover sin `position`): `max(position) + 1000` de la etapa.
- [x] `moveDeal` solo registra actividad si cambia la etapa (`Etapa: A → B`) o hay nota; reordenar no ensucia el historial.
- [x] `searchCompanies` trae los contactos en una sola consulta (`inArray`).
- [x] Actividades marcadas como `mcp_action` cuando el origen es MCP.

**Hecho cuando:** `curl localhost:3000/api/board` devuelve las etapas con sus deals. ⏳ Requiere la Fase 1 aplicada.

---

### Fase 3: Interfaz Kanban + Lista 🟡

**Objetivo:** tablero con drag & drop persistente y vista de tabla.

```bash
pnpm add vue-draggable-plus
pnpm add -D @tailwindcss/vite tailwindcss daisyui
```

Componentes con la convención de `AGENTS.md` (`<script setup lang="ts">`, orden script → template → style, `<style scoped>`):

| Archivo | Contenido |
|---------|-----------|
| `app/app.vue` | Carga `/api/board`, alterna Kanban/Lista, persiste movimientos y muestra avisos (sin base de datos, sin etapas). |
| `app/components/KanbanBoard.vue` | Columnas con `<VueDraggable>`; calcula la posición fraccionaria en `@add` / `@update` y emite `move`. |
| `app/components/DealCard.vue` | Tarjeta: título, contacto · empresa, monto. |
| `app/components/DealsTable.vue` | Tabla con todos los deals y su etapa. |
| `app/components/NewDealModal.vue` | Modal daisyUI que hace `POST /api/deals`. |
| `app/utils/format.ts` | `formatMoney` (CLP por defecto; ajustar moneda/locale). |
| `shared/types/crm.ts` | `BoardStage`, `BoardDeal`, `Contact`, `Company` (fechas como `string`, tal como llegan en JSON). |

Notas de `vue-draggable-plus`:
- Ejecuta su handler interno (que actualiza el `v-model`) **antes** del `@add` / `@update` del usuario, así que en ese momento `stage.deals` ya tiene el orden nuevo y se leen las posiciones vecinas directamente.
- `@remove` (columna origen) se ignora: el `@add` de la columna destino ya cubre el movimiento.
- No necesita `<ClientOnly>`: SortableJS se inicializa en `onMounted` y el paquete se importa sin errores en SSR.

Decisiones aplicadas:
- [x] Si el `PATCH` falla, se recarga el tablero (revierte el cambio optimista) y se muestra un `toast`.
- [x] Separado en componentes.
- [x] Montos con `Intl.NumberFormat`.

**Hecho cuando:** mover una tarjeta y recargar la página la mantiene en su nueva posición. ⏳ Requiere la Fase 1 aplicada.

---

### Fase 4: Capa MCP 🟡

**Objetivo:** agentes IA operan el CRM con las mismas funciones de servicio, protegidos por Bearer Token.

```bash
pnpm add -D @nuxtjs/mcp-toolkit
```

> `@nuxtjs/mcp-toolkit` (0.24) **no tiene `defineMcpMiddleware`**: la autenticación va en la opción `middleware` de `defineMcpHandler`, en `server/mcp/index.ts` (sobrescribe el handler por defecto `/mcp`). No requiere `experimental.asyncContext`, porque el middleware recibe el `event`.

| Archivo | Contenido |
|---------|-----------|
| `nuxt.config.ts` | Módulo `@nuxtjs/mcp-toolkit`; `mcp.name`, `version`, `description` e `instructions` para el agente. |
| `server/mcp/index.ts` | Middleware: `Authorization: Bearer <MCP_API_KEY>` comparado con `timingSafeEqual`; en producción falla si sigue `dev-secret-key`. |
| `server/mcp/resources/pipeline.ts` | Recurso `crm://pipeline/stages`: etapas con `id`, `name`, `order`. |
| `server/mcp/tools/create-lead.ts` | Crea deal (+ contacto/empresa). Reutiliza `createDealShape`. |
| `server/mcp/tools/companies-search.ts` | Busca empresas por nombre o industria, con sus contactos. |

Verificado en un build de producción: sin token o con token incorrecto → 401; con token → lista `create-lead`, `companies-search` y el recurso; argumentos inválidos se rechazan antes de llegar a la base.

> En `nuxt dev`, los archivos nuevos dentro de `server/mcp/` se descubren al arrancar: tras crearlos, reinicia el servidor.

**Hecho cuando:** un cliente MCP (p. ej. Claude) con el token lee las etapas, busca una empresa y crea un lead que aparece en el tablero. ⏳ Requiere la Fase 1 aplicada.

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
| `/deals/new` | Alta (`?contactId=` y `?stageId=` precargan el formulario) |
| `/deals/:id` | Detalle: datos, contacto, empresa, **historial de actividades** y notas |
| `/deals/:id/edit` | Edición (cambiar de etapa la registra en el historial) |
| `/contacts`, `/contacts/new`, `/contacts/:id`, `/contacts/:id/edit` | Listado, alta (`?companyId=`), detalle y edición |
| `/companies`, `/companies/new`, `/companies/:id`, `/companies/:id/edit` | Listado, alta, detalle y edición |

**API REST:** `POST /api/contacts`, `POST /api/companies`, `PATCH` y `DELETE` en `/api/{deals,contacts,companies}/:id`, `GET /api/deals/:id/activities` y `GET /api/stages`.

**Eliminar:**
- Empresa → sus contactos quedan sin empresa.
- Contacto → sus deals quedan sin contacto.
- Deal → se borran su historial y sus notas.
- Siempre con confirmación, que avisa qué se verá afectado.

**Navegación:**
- Migas de pan (`AppBreadcrumbs`) en todas las páginas de detalle, alta y edición.
- Enlaces cruzados entre deal ↔ contacto ↔ empresa.
- Accesos rápidos: "+ Deal" desde un contacto, "+ Contacto" desde una empresa.
- El sidebar marca la sección activa también en las subpáginas.

**Componentes:**
- `DealForm`, `ContactForm` y `CompanyForm` sirven para alta y edición.
- `ActivityTimeline` muestra el historial del deal.
- `AppToaster` y `useToast` dan avisos globales.
- `ConfirmDialog` y `useConfirm` dan confirmaciones globales.
- `NewDealModal` se reemplazó por la página `/deals/new`.

**Validación:**
- `readBodyAs` / `routeParamsAs` responden 400 con el primer error legible (p. ej. `email: Email inválido`).
- Los mensajes de Zod salen en español.
- Una empresa con nombre duplicado responde 409.
- El sitio web se normaliza (`acme.com` → `https://acme.com`).

---

### Fase 5: Endurecimiento ⬜

- [ ] Autenticación para la API REST y la UI (hoy cualquiera puede mover deals). La tabla `users` ya existe: el login solo reemplaza la implementación de `getCurrentUser()` en `server/utils/users.ts`.
- [ ] Tests del servicio contra una base de prueba (servicio `postgres-test` en el compose).
- [ ] ESLint + CI.
- [ ] Renumerado de posiciones cuando la diferencia entre vecinas sea muy pequeña (límite de precisión de la indexación fraccionaria).
- [ ] `Dockerfile` multi-etapa de la app (build + `.output/server/index.mjs`) y servicio `app` en el compose; migraciones al desplegar.
- [ ] README con el flujo de arranque.

---

## 6. Roadmap de Próximas Iteraciones (Fase 6)

- [ ] **Drawer de Detalle y Creación:** Panel lateral con daisyUI para crear tarjetas manualmente, editar montos y ver la línea de tiempo (`timeline`) de actividades.
- [ ] **Ampliación de Tools MCP:**
  - `deals-search`: Filtrar oportunidades por palabra clave, monto o etapa.
  - `contacts-search`: Buscar contactos por nombre, email o empresa y devolver sus UUIDs (y su empresa) para que el agente pueda reutilizar un contacto existente vía `contactId` al crear deals.
  - `deals-move-stage`: Permitir al agente IA mover tarjetas y dejar notas de seguimiento.
  - `pipeline-stages` (Resource): Exponer los UUIDs de etapas para evitar consultas innecesarias del LLM.
- [ ] **Filtros y Búsqueda Global:** Barra superior reactiva compartida entre el tablero Kanban y la vista de lista.