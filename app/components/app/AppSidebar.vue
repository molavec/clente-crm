<script setup lang="ts">
// #############
// Imports
// #############
import type { Component } from 'vue'
import { IconCompanies, IconContacts, IconDeals } from '#components'

// #############
// Composables
// #############
const route = useRoute()
const toast = useToast()
const pipelinesApi = usePipelines()
const viewsApi = useViews()
const { openViewDialog } = useViewDialog()
const { confirm } = useConfirm()
const { toggle: toggleTheme } = useTheme()
const settings = useAppSettings()
// Panel abierto o cerrado (cookie, para que el SSR ya lo pinte así)
const panelOpen = useSidebarPanel()
const { sourceUrl, login } = useRuntimeConfig().public
// Con login activo: usuario de la sesión (menú Cuenta) y salir
const { user } = useUserSession()
const auth = useAuth()

// #############
// Constantes
// #############
type ListSectionId = 'deals' | 'contacts' | 'companies'
type SectionId = ListSectionId | 'settings'

const SECTIONS = [
  { id: 'deals', label: 'Deals', to: '/deals', icon: IconDeals },
  { id: 'contacts', label: 'Contactos', to: '/contacts', icon: IconContacts },
  { id: 'companies', label: 'Empresas', to: '/companies', icon: IconCompanies },
] satisfies { id: ListSectionId, label: string, to: string, icon: Component }[]

/** Color de cada pipeline según su posición (los pipelines no guardan color). */
const PIPELINE_COLORS = ['primary', 'accent', 'warning', 'info', 'secondary', 'error']

// #############
// Estado reactivo
// #############
const query = ref('')
const creating = ref(false)
const userMenuRef = ref<HTMLDetailsElement>()

// #############
// Carga de datos
// #############
const { data: pipelines } = await usePipelineList()
const { data: savedViews } = await useViewList()

// #############
// Computed
// #############
// Sección por la primera parte de la ruta (incluye detalle, nuevo y editar);
// la configuración de un pipeline pertenece a Deals
const section = computed<SectionId>(() => {
  const first = route.path.split('/')[1] ?? ''
  return first === 'contacts' || first === 'companies' || first === 'settings' ? first : 'deals'
})

/** Sección de listado (con vistas); null en Configuración. */
const listSection = computed(() => (section.value === 'settings' ? null : section.value))

const sectionLabel = computed(() => SECTIONS.find((s) => s.id === section.value)?.label ?? 'Configuración')

/** Grupo de configuración abierto (/settings/<grupo>). */
const activeSettingsGroup = computed(() => (section.value === 'settings' ? String(route.params.group ?? '') : null))

/** Nombre de la organización: la última palabra va destacada ("Clente CRM" → Clente + CRM). */
const brand = computed(() => {
  const words = settings.value.organization.name.split(/\s+/)
  return words.length > 1 ? { start: `${words.slice(0, -1).join(' ')} `, end: words.at(-1)! } : { start: '', end: words[0]! }
})

/** Pipeline abierto: el del tablero (?pipeline=<id> o, sin él, el primero) o el de /pipelines/<id>. */
const activePipelineId = computed(() => {
  if (route.path === '/deals') {
    return queryString(route.query.pipeline) ?? defaultPipeline(pipelines.value, settings.value.deals.defaultPipelineId)?.id ?? null
  }
  if (route.path.startsWith('/pipelines/')) return String(route.params.id ?? '')
  return null
})

const filteredPipelines = computed(() => {
  const q = query.value.trim().toLowerCase()
  return pipelines.value
    .map((p, i) => ({ ...p, color: `var(--color-${PIPELINE_COLORS[i % PIPELINE_COLORS.length]})` }))
    .filter((p) => !q || p.name.toLowerCase().includes(q))
})

const maxOpenValue = computed(() => Math.max(1, ...pipelines.value.map((p) => p.openValue)))

/** Vistas de la sección: las por defecto primero (no editables) y luego las propias. */
const sectionViews = computed(() => (listSection.value ? viewsOf(listSection.value, savedViews.value) : []))

/** Vista aplicada en el listado abierto (?view=<id>; sin ella, la primera). Null fuera del listado. */
const activeViewId = computed(() =>
  listSection.value && route.path === VIEW_RESOURCE_PATHS[listSection.value] ? findActiveView(sectionViews.value, queryString(route.query.view)).id : null)

// #############
// Ciclo de vida
// #############
// El menú Cuenta (details) se cierra al hacer clic fuera
const handleOutsideClick = (e: MouseEvent) => {
  if (userMenuRef.value?.open && !userMenuRef.value.contains(e.target as Node)) userMenuRef.value.open = false
}

onMounted(() => document.addEventListener('click', handleOutsideClick))
onBeforeUnmount(() => document.removeEventListener('click', handleOutsideClick))

// #############
// Event handlers
// #############
const handleNewView = () => {
  if (!listSection.value) return
  openViewDialog({ resource: listSection.value, pipelineId: activePipelineId.value })
}

const handleEditView = (view: ListView) => {
  openViewDialog({ resource: view.resource, view, pipelineId: activePipelineId.value })
}

// Si se borra la vista abierta, el listado vuelve a la primera (por defecto)
const handleDeleteView = async (view: ListView) => {
  const ok = await confirm({ title: `¿Eliminar la vista "${view.name}"?`, message: 'Solo se borra la vista; los datos no cambian.', confirmLabel: 'Eliminar', danger: true })
  if (!ok) return
  try {
    await viewsApi.remove(view.id)
    toast.success(`Vista "${view.name}" eliminada`)
    if (activeViewId.value === view.id) await navigateTo(viewLink(view.resource, DEFAULT_VIEWS[view.resource][0]!.id, activePipelineId.value))
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo eliminar la vista'))
  }
}

// Crea el pipeline con las etapas por defecto y abre su configuración para nombrarlo
const handleNewPipeline = async () => {
  if (creating.value) return
  creating.value = true
  try {
    const pipeline = await pipelinesApi.create()
    toast.success(`Pipeline "${pipeline.name}" creado con las etapas por defecto`)
    await navigateTo(`/pipelines/${pipeline.id}`)
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo crear el pipeline'))
  } finally {
    creating.value = false
  }
}
</script>

<template>
  <div class="sidebar">
    <!-- Riel: secciones -->
    <nav class="rail" aria-label="Secciones">
      <NuxtLink to="/deals" class="logo" :aria-label="settings.organization.name">{{ initials(settings.organization.name).slice(0, 1) }}</NuxtLink>

      <ul class="rail-list">
        <li v-for="s in SECTIONS" :key="s.id">
          <NuxtLink
            :to="s.to"
            class="rail-item"
            :class="{ 'is-active': section === s.id }"
            :aria-current="section === s.id ? 'page' : undefined"
            @click="panelOpen = true"
          >
            <span class="rail-icon-box">
              <component :is="s.icon" class="icon" />
            </span>
            <span class="rail-label">{{ s.label }}</span>
          </NuxtLink>
        </li>
      </ul>

      <ul class="rail-list rail-bottom">
        <li class="panel-toggle">
          <button
            type="button"
            class="rail-item"
            :aria-label="panelOpen ? 'Ocultar panel' : 'Mostrar panel'"
            :aria-pressed="panelOpen"
            @click="panelOpen = !panelOpen"
          >
            <span class="rail-icon-box">
              <IconPanel class="icon" />
            </span>
            <span class="rail-label">Panel</span>
          </button>
        </li>
        <li>
          <button type="button" class="rail-item" aria-label="Cambiar tema claro u oscuro" @click="toggleTheme">
            <span class="rail-icon-box">
              <IconTheme class="icon" />
            </span>
            <span class="rail-label">Tema</span>
          </button>
        </li>
        <li>
          <NuxtLink
            to="/settings/organization"
            class="rail-item"
            :class="{ 'is-active': section === 'settings' }"
            :aria-current="section === 'settings' ? 'page' : undefined"
          >
            <span class="rail-icon-box">
              <IconSettings class="icon" />
            </span>
            <span class="rail-label">Ajustes</span>
          </NuxtLink>
        </li>
        <!-- Cuenta (solo con login): nombre, email y salir -->
        <li v-if="login.enabled && user">
          <details ref="userMenuRef" class="dropdown dropdown-right dropdown-end user-menu">
            <summary class="rail-item" :aria-label="`Cuenta de ${user.name}`">
              <span class="rail-icon-box">
                <AppAvatar :name="user.name" size="xs" tone="primary" />
              </span>
              <span class="rail-label">Cuenta</span>
            </summary>
            <div class="dropdown-content user-menu-content bg-base-100 text-base-content">
              <p class="font-semibold truncate">{{ user.name }}</p>
              <p class="text-xs opacity-60 truncate">{{ user.email }}</p>
              <button type="button" class="btn btn-sm btn-ghost justify-start mt-2" @click="auth.logout()">
                Cerrar sesión
              </button>
            </div>
          </details>
        </li>
      </ul>
    </nav>

    <!-- Panel de la sección -->
    <aside class="panel bg-base-100" :class="{ 'is-closed': !panelOpen }">
      <div class="panel-inner">
        <header class="panel-head">
          <NuxtLink to="/deals" class="brand"><img src="/clente-logo.svg" alt="" class="brand-logo logo-light"><img src="/clente-logo-white.svg" alt="" class="brand-logo logo-dark">{{ brand.start }}<span class="text-primary">{{ brand.end }}</span></NuxtLink>
          <button type="button" class="btn btn-ghost btn-square btn-xs panel-hide" aria-label="Ocultar panel" @click="panelOpen = false">
            <IconChevronLeft class="icon icon-sm" />
          </button>
        </header>

        <h2 class="section-title">{{ sectionLabel }}</h2>

        <template v-if="section === 'deals'">
          <label v-if="pipelines.length > 4" class="input input-sm w-full">
            <IconSearch class="icon icon-sm opacity-50" />
            <input v-model="query" type="search" placeholder="Buscar pipeline…">
          </label>

          <!-- Pipelines con sus cifras -->
          <section>
            <div class="group-head">
              <h3>Pipelines</h3>
              <button
                type="button"
                class="btn btn-ghost btn-square btn-xs"
                aria-label="Nuevo pipeline"
                title="Nuevo pipeline"
                :disabled="creating"
                @click="handleNewPipeline"
              >
                <IconPlus class="icon icon-sm" />
              </button>
            </div>

            <ul class="pipes">
              <li v-for="p in filteredPipelines" :key="p.id">
                <NuxtLink
                  :to="{ path: '/deals', query: { pipeline: p.id } }"
                  class="pipe"
                  :class="{ 'is-active': activePipelineId === p.id }"
                >
                  <span class="pipe-row">
                    <span class="dot" :style="{ background: p.color }" />
                    <span class="pipe-name">{{ p.name }}</span>
                    <span class="pipe-count" :title="`${p.openCount} deals abiertos`">{{ p.openCount }}</span>
                  </span>
                  <span class="pipe-row pipe-meta">
                    <span class="meter"><span :style="{ width: `${(p.openValue / maxOpenValue) * 100}%`, background: p.color }" /></span>
                    <span :title="formatMoney(p.openValue)">{{ formatCompactMoney(p.openValue) }}</span>
                  </span>
                </NuxtLink>
              </li>
              <li v-if="!filteredPipelines.length" class="empty">
                {{ pipelines.length ? 'Ningún pipeline coincide.' : 'No hay pipelines.' }}
              </li>
            </ul>
          </section>

        </template>

        <!-- Configuración: grupos de opciones -->
        <section v-if="section === 'settings'">
          <ul class="views">
            <li v-for="group in SETTINGS_GROUPS" :key="group.id" class="view-item">
              <NuxtLink
                :to="`/settings/${group.id}`"
                class="view-link"
                :class="{ 'is-active': activeSettingsGroup === group.id }"
                :aria-current="activeSettingsGroup === group.id ? 'page' : undefined"
              >
                <span class="view-name">{{ group.label }}</span>
                <span v-if="group.scope === 'user'" class="badge badge-ghost badge-xs">Personal</span>
              </NuxtLink>
            </li>
          </ul>
        </section>

        <!-- Vistas: filtros guardados del listado -->
        <section v-else>
          <div class="group-head">
            <h3>Vistas</h3>
            <button type="button" class="btn btn-ghost btn-square btn-xs" aria-label="Nueva vista" title="Nueva vista" @click="handleNewView">
              <IconPlus class="icon icon-sm" />
            </button>
          </div>
          <ul class="views">
            <li v-for="view in sectionViews" :key="view.id" class="view-item">
              <NuxtLink
                :to="viewLink(view.resource, view.id, activePipelineId)"
                class="view-link"
                :class="{ 'is-active': activeViewId === view.id }"
                :aria-current="activeViewId === view.id ? 'page' : undefined"
              >
                <span class="view-name">{{ view.name }}</span>
              </NuxtLink>
              <span v-if="!view.builtIn" class="view-actions">
                <button type="button" class="btn btn-ghost btn-square btn-xs" :aria-label="`Editar ${view.name}`" title="Editar" @click="handleEditView(view)">
                  <IconPencil class="icon icon-sm" />
                </button>
                <button type="button" class="btn btn-ghost btn-square btn-xs text-error" :aria-label="`Eliminar ${view.name}`" title="Eliminar" @click="handleDeleteView(view)">
                  <IconTrash class="icon icon-sm" />
                </button>
              </span>
            </li>
          </ul>
        </section>

        <!-- Atribución y aviso AGPLv3 (secciones 7b y 13, ver NOTICE): deben mantenerse visibles -->
        <footer class="panel-foot">
          <a href="https://github.com/molavec/clente-crm" target="_blank" rel="noopener">Powered by Clente CRM</a>
          · <a :href="sourceUrl" target="_blank" rel="noopener">Código fuente</a>
          · <span title="GNU Affero General Public License v3">AGPLv3</span>
        </footer>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.sidebar {
  --rail: 4.5rem;
  --panel: 15.5rem;

  display: flex;
  height: 100%;
  min-height: 100dvh;
}

/* Los componentes Icon* miden 1em: el tamaño se da con font-size */
.icon {
  font-size: 1.25rem;
}

.icon-sm {
  font-size: 1rem;
}

/* Riel: neutral en ambos temas, para separarlo del panel */
.rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  width: var(--rail);
  flex-shrink: 0;
  padding: 1rem 0;
  background: var(--color-neutral);
  color: var(--color-neutral-content);
}

.logo {
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 0.75rem;
  background: var(--color-primary);
  color: var(--color-primary-content);
  font-size: 1.0625rem;
  font-weight: 800;
}

.rail-list {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  width: 100%;
}

.rail-bottom {
  margin-top: auto;
}

/* Menú Cuenta: el summary se ve como un ítem más del riel */
.user-menu summary {
  list-style: none;
}

.user-menu summary::-webkit-details-marker {
  display: none;
}

.user-menu-content {
  z-index: 40;
  display: flex;
  flex-direction: column;
  width: 15rem;
  margin-left: 0.5rem;
  padding: 0.75rem;
  border: 1px solid var(--color-base-300);
  border-radius: var(--radius-box);
  box-shadow: 0 12px 32px -12px rgb(0 0 0 / 0.25);
}

.rail-item {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.1875rem;
  width: 100%;
  padding: 0.25rem 0;
  color: color-mix(in oklab, var(--color-neutral-content) 60%, transparent);
  cursor: pointer;
  transition: color 150ms ease;
}

.rail-icon-box {
  display: grid;
  place-items: center;
  width: 2.5rem;
  height: 2rem;
  border-radius: var(--radius-field);
  transition: background 150ms ease;
}

.rail-label {
  font-size: 0.625rem;
  font-weight: 500;
  letter-spacing: 0.01em;
}

.rail-item:hover,
.rail-item:focus-visible {
  color: var(--color-neutral-content);
}

.rail-item:hover .rail-icon-box {
  background: color-mix(in oklab, var(--color-neutral-content) 10%, transparent);
}

.rail-item.is-active {
  color: var(--color-neutral-content);
}

.rail-item.is-active .rail-icon-box {
  background: color-mix(in oklab, var(--color-primary) 40%, transparent);
}

.rail-item.is-active .rail-label {
  font-weight: 700;
}

/* Marca de la sección activa en el borde del riel */
.rail-item.is-active::before {
  content: '';
  position: absolute;
  top: 0.5rem;
  left: 0;
  width: 0.1875rem;
  height: 1.5rem;
  border-radius: 0 9999px 9999px 0;
  background: var(--color-primary);
}

/* Panel */
.panel {
  width: var(--panel);
  overflow: hidden;
  border-right: 1px solid var(--color-base-300);
  transition: width 220ms ease;
}

.panel.is-closed {
  width: 0;
  border-right-width: 0;
}

/* Ancho fijo por dentro: al cerrar no se reacomoda el contenido */
.panel-foot {
  margin-top: auto;
  padding-top: 0.75rem;
  border-top: 1px solid var(--color-base-300);
  font-size: 0.75rem;
  opacity: 0.6;
}

.panel-foot a:hover {
  color: var(--color-primary);
}

.panel-inner {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  width: var(--panel);
  height: 100%;
  padding: 1.125rem 0.875rem;
  overflow-y: auto;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-inline: 0.25rem;
}

.brand {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 1.125rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  white-space: nowrap;
}

.brand-logo {
  width: 1.75rem;
  height: 1.75rem;
  flex-shrink: 0;
}

.section-title {
  /* Pegado a la marca: el gap del panel lo separaría demasiado */
  margin-top: -0.5rem;
  padding-inline: 0.25rem;
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 1.5rem;
  margin-bottom: 0.375rem;
  padding-inline: 0.25rem;
}

.group-head h3 {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: color-mix(in oklab, var(--color-base-content) 55%, transparent);
}

/* Pipelines */
.pipes {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.pipe {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  padding: 0.5rem 0.625rem;
  border: 1px solid transparent;
  border-radius: var(--radius-field);
  transition: background 150ms ease, border-color 150ms ease;
}

.pipe:hover {
  background: var(--color-base-200);
}

.pipe.is-active {
  border-color: color-mix(in oklab, var(--color-primary) 35%, transparent);
  background: color-mix(in oklab, var(--color-primary) 8%, var(--color-base-100));
}

.pipe-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}

.dot {
  width: 0.5rem;
  height: 0.5rem;
  flex-shrink: 0;
  border-radius: 9999px;
}

.pipe-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.875rem;
  font-weight: 500;
}

.pipe.is-active .pipe-name {
  font-weight: 650;
}

.pipe-count,
.pipe-meta {
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  color: color-mix(in oklab, var(--color-base-content) 55%, transparent);
}

.pipe-meta {
  padding-left: 1rem;
  font-size: 0.6875rem;
}

.meter {
  flex: 1;
  height: 0.25rem;
  overflow: hidden;
  border-radius: 9999px;
  background: var(--color-base-300);
}

.meter span {
  display: block;
  height: 100%;
  border-radius: inherit;
  transition: width 300ms ease;
}

.empty {
  padding: 0.5rem 0.625rem;
  font-size: 0.8125rem;
  color: color-mix(in oklab, var(--color-base-content) 50%, transparent);
}

/* Vistas */
.views {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
}

.view-item {
  position: relative;
}

.view-link {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.375rem 0.625rem;
  border-radius: var(--radius-field);
  font-size: 0.875rem;
  transition: background 150ms ease;
}

.view-link:hover {
  background: var(--color-base-200);
}

.view-link.is-active {
  background: color-mix(in oklab, var(--color-primary) 12%, var(--color-base-100));
  font-weight: 600;
}

.view-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Editar y borrar (solo vistas propias): aparecen al pasar el mouse */
.view-actions {
  position: absolute;
  top: 50%;
  right: 0.25rem;
  display: flex;
  translate: 0 -50%;
  border-radius: var(--radius-field);
  background: var(--color-base-200);
  opacity: 0;
  transition: opacity 150ms ease;
}

.view-item:hover .view-actions,
.view-actions:focus-within {
  opacity: 1;
}

/* Móvil (drawer): el panel siempre visible y sin botones para ocultarlo */
@media (max-width: 1023px) {
  .panel.is-closed {
    width: var(--panel);
    border-right-width: 1px;
  }

  .panel-toggle,
  .panel-hide {
    display: none;
  }
}
</style>
