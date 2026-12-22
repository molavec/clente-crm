# AGENTS.md

Guía para agentes de IA que trabajan en este repositorio.

## Proyecto

**clentecrm**: mini CRM (vistas Kanban + Lista) construido con **Nuxt 4** (motor de servidor Nitro).

- **Base de datos:** PostgreSQL + Drizzle ORM (`postgres` driver, `drizzle-kit`).
- **UI:** Tailwind CSS v4 + daisyUI.
- **Agentes IA:** MCP vía `@nuxtjs/mcp-toolkit` + `zod`.
- **Gestor de paquetes:** `pnpm` (no usar npm ni yarn).
- **Plan de referencia:** `docs/init-plan.md`, organizado en fases. Revisa en qué fase está el trabajo antes de implementar.

## Documentación

- `landing/content/docs/`: fuente única de la documentación publicada, en tres pestañas: `1.usuarios/`, `2.despliegue/` y `3.desarrolladores/`. Si un cambio afecta cómo se usa, se despliega o se programa, actualízala.
- `docs/`: planificación, borradores y operación interna del mantenedor (ver `docs/README.md`). No dupliques ahí lo publicado.

## Estructura (Nuxt 4)

```text
app/                  # Frontend (Vue). Componentes, páginas, assets.
server/               # Backend Nitro
  api/                # Endpoints REST
  database/           # schema.ts, seed.ts y migrations/ de Drizzle
  utils/              # db.ts y crm.service.ts (lógica de negocio)
  mcp/                # Middleware, tools y resources MCP
```

- Componentes agrupados por prefijo en `app/components/<grupo>/` (`app/`, `company/`, `contact/`, `deal/`, `detail/`, `icon/`, `inline/`, `settings/`). Nuxt quita el prefijo repetido: `deal/DealCard.vue` → `<DealCard>`. Un componente nuevo va en la carpeta de su prefijo (y el nombre del archivo lleva ese prefijo).
- Composables de datos en `app/composables/`: por recurso, uno de carga (`useDeal(id)`, `useBoard(pipelineId)`, `usePipelineList()`, `useContactList()`…) y uno de acciones (`useDeals()`, `useContacts()`, `useCompanies()`, `usePipelines()`, `useNotes()`).
- Configuración general (`shared/utils/settings.ts`): jsonb global (`app_settings`) y por usuario (`users.preferences`). Se leen con `useAppSettings()` / `useUserPreferences()` y en el servidor con `getAppSettings()`. Una opción nueva se agrega al esquema y a los valores por defecto, sin migración.
- La referencia de la API para integraciones (`/api/docs`, `/api/openapi.json`) sale de `server/utils/openapi.ts`: una ruta nueva de un recurso documentado (todos menos tablero, usuarios, configuración y `/api/me/*`) se agrega a `ENDPOINTS`, su esquema Zod de entrada a `SCHEMAS` y el de respuesta a `RESPONSES`; `pnpm check:openapi` (con el servidor en marcha) verifica que no falte ninguna. Una ruta que solo debe usarse con sesión (credenciales, administración) se agrega a `SESSION_ONLY_API` (`server/utils/api-access.ts`).
- La lógica de negocio vive en `server/utils/crm.service.ts` y la comparten la API REST y las herramientas MCP. No dupliques lógica en los handlers.
- Aprovecha los auto-imports de Nuxt y Nitro (`ref`, `computed`, `useFetch`, `defineEventHandler`, utilidades de `server/utils/`, etc.).

## Componentes Vue (obligatorio)

Todo archivo `.vue` debe cumplir:

1. **TypeScript:** usar siempre `<script setup lang="ts">` (Composition API).
2. **Orden de bloques:** `<script>` → `<template>` → `<style>`.
3. **CSS scoped:** los estilos del componente van en `<style scoped>`. Los estilos globales solo en `app/assets/css/main.css`.
4. **Orden dentro de `<script setup>`:**
   1. Imports
   2. Composables (`useRoute()`, composables propios, etc.)
   3. Constantes
   4. `defineProps` / `defineEmits` / `defineModel`
   5. Estado reactivo (`ref`, `reactive`)
   6. Carga de datos (`useFetch`, `useAsyncData` o composables de datos)
   7. `computed`
   8. Watchers (`watch`, `watchEffect`)
   9. Ciclo de vida (`onMounted`, etc.)
   10. Funciones
   11. Event handlers (`handleClick`, etc.)

   Cada sección lleva un título sin número con este formato (no usar `// ---`):

   ```ts
   // #############
   // Imports
   // #############
   ```

   - Incluir solo las secciones que el archivo usa.
   - Los comentarios dentro de funciones se mantienen como estén.
   - Reordenar no debe cambiar el comportamiento: una `const` (función o valor) debe declararse antes de usarse durante la inicialización (valor inicial de un `ref`, `computed` evaluado al instante, `watch` con `immediate: true`), o lanza un error TDZ. Mantener el orden de los `await` de nivel superior, porque define el orden de las peticiones. Si una dependencia impide el orden estándar, conservar el orden necesario y explicarlo con un comentario breve.

```vue
<script setup lang="ts">
// #############
// Props & emits
// #############
const props = defineProps<{ title: string }>()

// #############
// Estado reactivo
// #############
const count = ref(0)
</script>

<template>
  <div class="card">
    <h3>{{ props.title }}</h3>
    <button class="btn btn-sm" @click="count++">{{ count }}</button>
  </div>
</template>

<style scoped>
.card {
  min-width: 16rem;
}
</style>
```

## Convenciones de código

- Preferir arrow functions (`const toggle = () => { ... }`).
- Nombres:
  - Componentes: PascalCase (`DealCard.vue`).
  - Composables: camelCase con prefijo `use` (`useDeals.ts`).
  - Variables y funciones: camelCase.
  - Constantes: UPPER_SNAKE_CASE.
  - Tipos e interfaces: PascalCase.
- **Fetch en composables:** las llamadas a la API (`useFetch`, `$fetch`) van en composables de `app/composables/` (p. ej. `useDeals()`). Los componentes y páginas usan el composable y no llaman a `/api/...` directamente.

## Comandos

```bash
pnpm dev            # servidor de desarrollo
pnpm build          # build de producción
pnpm db:up          # levanta PostgreSQL (docker compose)
pnpm db:down        # detiene PostgreSQL
pnpm db:generate    # genera migración desde schema.ts
pnpm db:migrate     # aplica migraciones
pnpm db:studio      # explorador de la base de datos
```

## Reglas

- No versionar `.env`; las variables nuevas se documentan en `.env.example` (desarrollo) y, si aplican al despliegue con Docker, también en `deploy/.env.example` (con valores vacíos para los secretos).
- El usuario que realiza una acción se obtiene **solo** con `getCurrentUser(event)` (y `getMcpUser()` en herramientas MCP), de `server/utils/users.ts`. No buscar usuarios por email ni leer la sesión en otros lugares: `getCurrentUser` resuelve el modo sin login (usuario por defecto) y el con login (sesión), y responde 401 si no hay usuario.
- Login opcional (`NUXT_PUBLIC_LOGIN_ENABLED`): con él, `server/middleware/auth.ts` exige sesión en toda `/api/**` salvo `/api/auth/**` y los endpoints OAuth públicos. Una ruta pública nueva se agrega a su lista `PUBLIC_API`, y una página pública a `PUBLIC_PAGES` de `app/middleware/auth.global.ts`.
- Tokens, códigos y secretos OAuth se guardan solo como hash (`hashToken`) y se comparan con `safeEqual` (`server/utils/oauth.service.ts`).
- `useFetch` devuelve datos con reactividad superficial (`deep: false` por defecto en Nuxt 4). Si el componente modifica esos datos por dentro (p. ej. drag & drop), usar `deep: true`.
- En las rutas de `server/api/`, validar con `readBodyAs(event, schema)` y `routeParamsAs(event, schema)` (`server/utils/validation.ts`), no con `readValidatedBody` / `getValidatedRouterParams` de h3: estos re-envuelven el error como "Validation Error" y el mensaje legible se pierde.
- Demo pública (`NUXT_DEMO_MODE`, Vercel + Neon): ver `docs/demo-vercel.md`. Si agregas una tabla, súmala a `RESET_TABLES` y, si hace falta, a los datos de `server/database/demo-data.ts`. Las migraciones nuevas no se aplican solas en Neon: hay que correrlas con `.env.demo` (ver el doc).
- Producción en Vercel (Supabase o Neon): ver `landing/content/docs/2.despliegue/2.servidor/3.vercel.md (bases en 3.base-de-datos/)`. El script `vercel-build` aplica las migraciones (`server/database/deploy-migrate.ts`) con `MIGRATION_DATABASE_URL`; una migración nueva debe poder convivir unos minutos con el código anterior.
- Los cambios de esquema se hacen en `server/database/schema.ts` y se aplican con `db:generate` + `db:migrate` (no mezclar con `db:push`). Quién migra en cada entorno: `landing/content/docs/2.despliegue/2.servidor/4.migraciones.md`.
