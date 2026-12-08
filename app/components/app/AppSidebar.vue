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

// #############
// Constantes
// #############
type SectionId = 'deals' | 'contacts' | 'companies'

const SECTIONS = [
  { id: 'deals', label: 'Deals', to: '/deals', icon: IconDeals },
  { id: 'contacts', label: 'Contactos', to: '/contacts', icon: IconContacts },
  { id: 'companies', label: 'Empresas', to: '/companies', icon: IconCompanies },
] satisfies { id: SectionId, label: string, to: string, icon: Component }[]

/** Color de cada pipeline según su posición (los pipelines no guardan color). */
const PIPELINE_COLORS = ['primary', 'accent', 'warning', 'info', 'secondary', 'error']

// #############
// Estado reactivo
// #############
// En cookie para que el SSR ya lo pinte abierto o cerrado
const panelOpen = useCookie<boolean>('sidebar-panel', { default: () => true, maxAge: 60 * 60 * 24 * 365 })
const query = ref('')
const creating = ref(false)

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
  return first === 'contacts' || first === 'companies' ? first : 'deals'
})

const currentSection = computed(() => SECTIONS.find((s) => s.id === section.value)!)

/** Pipeline abierto: el del tablero (?pipeline=<id> o, sin él, el primero) o el de /pipelines/<id>. */
const activePipelineId = computed(() => {
  if (route.path === '/deals') {
    return typeof route.query.pipeline === 'string' ? route.query.pipeline : pipelines.value[0]?.id ?? null
  }
  if (route.path.startsWith('/pipelines/')) return String(route.params.id ?? '')
  return null
})

const activePipeline = computed(() => pipelines.value.find((p) => p.id === activePipelineId.value) ?? null)

const filteredPipelines = computed(() => {
  const q = query.value.trim().toLowerCase()
  return pipelines.value
    .map((p, i) => ({ ...p, color: `var(--color-${PIPELINE_COLORS[i % PIPELINE_COLORS.length]})` }))
    .filter((p) => !q || p.name.toLowerCase().includes(q))
})

const maxOpenValue = computed(() => Math.max(1, ...pipelines.value.map((p) => p.openValue)))

/** Cifras del pie: las del pipeline abierto o, si no hay, las de todos. */
const summary = computed(() => {
  if (activePipeline.value) return { ...activePipeline.value, label: activePipeline.value.name }
  return pipelines.value.reduce(
    (acc, p) => ({ ...acc, openValue: acc.openValue + p.openValue, openCount: acc.openCount + p.openCount, wonCount: acc.wonCount + p.wonCount }),
    { label: 'Todos los pipelines', openValue: 0, openCount: 0, wonCount: 0 },
  )
})

/** Vistas de la sección: las por defecto primero (no editables) y luego las propias. */
const sectionViews = computed(() => [...DEFAULT_VIEWS[section.value], ...savedViews.value.filter((v) => v.resource === section.value)])

/** Vista aplicada en el listado abierto (?view=<id>; sin ella, la primera). Null fuera del listado. */
const activeViewId = computed(() => {
  if (route.path !== VIEW_RESOURCE_PATHS[section.value]) return null
  const id = typeof route.query.view === 'string' ? route.query.view : null
  return sectionViews.value.some((v) => v.id === id) ? id : sectionViews.value[0]?.id ?? null
})

// #############
// Event handlers
// #############
const handleNewView = () => {
  openViewDialog({ resource: section.value, pipelineId: activePipelineId.value })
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
    await refreshPipelineList()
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
      <NuxtLink to="/deals" class="logo" aria-label="Nuxt CRM">N</NuxtLink>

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
      </ul>
    </nav>

    <!-- Panel de la sección -->
    <aside class="panel bg-base-100" :class="{ 'is-closed': !panelOpen }">
      <div class="panel-inner">
        <header class="panel-head">
          <NuxtLink to="/deals" class="brand">Nuxt <span class="text-primary">CRM</span></NuxtLink>
          <button type="button" class="btn btn-ghost btn-square btn-xs panel-hide" aria-label="Ocultar panel" @click="panelOpen = false">
            <IconChevronLeft class="icon icon-sm" />
          </button>
        </header>

        <h2 class="section-title">{{ currentSection.label }}</h2>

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

        <!-- Vistas: filtros guardados del listado -->
        <section>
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

        <template v-if="section === 'deals'">
          <!-- Resumen -->
          <footer class="summary">
            <p class="summary-label">{{ summary.label }}</p>
            <p class="summary-value" :title="formatMoney(summary.openValue)">{{ formatCompactMoney(summary.openValue) }}</p>
            <p class="summary-sub">
              {{ summary.openCount }} {{ summary.openCount === 1 ? 'deal abierto' : 'deals abiertos' }}
              · {{ summary.wonCount }} {{ summary.wonCount === 1 ? 'ganado' : 'ganados' }}
            </p>
          </footer>
        </template>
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
  font-size: 1.125rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  white-space: nowrap;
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

/* Resumen al pie del panel */
.summary {
  margin-top: auto;
  padding: 1rem;
  border-radius: var(--radius-box);
  background:
    radial-gradient(12rem 6rem at 100% 0%, color-mix(in oklab, var(--color-primary) 22%, transparent), transparent 70%),
    var(--color-base-200);
}

.summary-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.75rem;
  color: color-mix(in oklab, var(--color-base-content) 60%, transparent);
}

.summary-value {
  margin-top: 0.125rem;
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.summary-sub {
  margin-top: 0.25rem;
  font-size: 0.75rem;
  color: color-mix(in oklab, var(--color-base-content) 60%, transparent);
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
