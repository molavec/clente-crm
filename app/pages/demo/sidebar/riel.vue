<script setup lang="ts">
// #############
// Composables
// #############
definePageMeta({ layout: false })
useHead({ title: 'Demo · Sidebar Riel' })

// #############
// Constantes
// #############
// Datos de ejemplo: esta página es solo una referencia visual, sin base de datos
type SectionId = 'deals' | 'contacts' | 'companies' | 'reports'

const ICONS: Record<SectionId | 'settings' | 'search' | 'plus' | 'collapse' | 'sun' | 'moon' | 'menu', string> = {
  deals: 'M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v6h-4z',
  contacts: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20a8 8 0 0 1 16 0',
  companies: 'M4 20V6l8-3v17M12 9h8v11M8 8v.01M8 12v.01M8 16v.01M16 13v.01M16 17v.01M2 20h20',
  reports: 'M4 20h16M7 16v-5M12 16V8M17 16v-8',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.8 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.8-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3.4 15H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 9 3.4V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.8 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 20.6 9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 2z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  plus: 'M12 5v14M5 12h14',
  collapse: 'M15 6l-6 6 6 6',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  menu: 'M4 6h16M4 12h16M4 18h16',
}

const SECTIONS: { id: SectionId, label: string }[] = [
  { id: 'deals', label: 'Deals' },
  { id: 'contacts', label: 'Contactos' },
  { id: 'companies', label: 'Empresas' },
  { id: 'reports', label: 'Reportes' },
]

const PIPELINES = [
  { id: 'p1', name: 'Ventas B2B', deals: 23, value: 412000000, color: 'var(--color-primary)' },
  { id: 'p2', name: 'Renovaciones', deals: 11, value: 128000000, color: 'var(--color-accent)' },
  { id: 'p3', name: 'Partners', deals: 6, value: 54000000, color: 'var(--color-warning)' },
  { id: 'p4', name: 'Proyectos especiales con nombre largo', deals: 2, value: 18000000, color: 'var(--color-info)' },
]

/** Vistas guardadas de cada sección: así el panel cambia con el riel. */
const VIEWS: Record<SectionId, { label: string, count: number, hot?: boolean }[]> = {
  deals: [
    { label: 'Mis deals', count: 14 },
    { label: 'Cierran este mes', count: 5, hot: true },
    { label: 'Sin actividad · 7 días', count: 3 },
  ],
  contacts: [
    { label: 'Todos', count: 248 },
    { label: 'Agregados esta semana', count: 12 },
    { label: 'Sin empresa', count: 9, hot: true },
  ],
  companies: [
    { label: 'Todas', count: 86 },
    { label: 'Con deals abiertos', count: 31 },
    { label: 'Sin contacto principal', count: 4, hot: true },
  ],
  reports: [
    { label: 'Embudo por etapa', count: 0 },
    { label: 'Ganados vs perdidos', count: 0 },
  ],
}

const STAGES = ['Nuevo Lead', 'Contactado', 'Propuesta', 'Negociación']

const MONEY = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', notation: 'compact', maximumFractionDigits: 0 })

// #############
// Estado reactivo
// #############
const theme = ref<'crm-light' | 'crm-dark'>('crm-light')
const section = ref<SectionId>('deals')
const activePipeline = ref('p1')
const panelOpen = ref(true)
const mobileOpen = ref(false)
const query = ref('')

// #############
// Computed
// #############
const sectionLabel = computed(() => SECTIONS.find((s) => s.id === section.value)?.label ?? '')

const maxValue = computed(() => Math.max(...PIPELINES.map((p) => p.value)))

const filteredPipelines = computed(() => {
  const q = query.value.trim().toLowerCase()
  return q ? PIPELINES.filter((p) => p.name.toLowerCase().includes(q)) : PIPELINES
})

const current = computed(() => PIPELINES.find((p) => p.id === activePipeline.value) ?? PIPELINES[0]!)

// #############
// Event handlers
// #############
// Elegir otra sección en el riel vuelve a abrir el panel (si estaba oculto)
const handleSection = (id: SectionId) => {
  if (section.value === id && panelOpen.value) {
    panelOpen.value = false
    return
  }
  section.value = id
  panelOpen.value = true
}

const handleTheme = () => {
  theme.value = theme.value === 'crm-light' ? 'crm-dark' : 'crm-light'
}
</script>

<template>
  <div class="rl-page bg-base-200 text-base-content" :data-theme="theme">
    <!-- Barra superior solo en móvil -->
    <header class="rl-topbar bg-base-100">
      <button class="btn btn-ghost btn-square btn-sm" aria-label="Abrir menú" @click="mobileOpen = true">
        <svg class="rl-icon" viewBox="0 0 24 24"><path :d="ICONS.menu" /></svg>
      </button>
      <span class="font-semibold">Clente CRM</span>
    </header>

    <div v-if="mobileOpen" class="rl-overlay" @click="mobileOpen = false" />

    <div class="rl-nav" :class="{ 'is-mobile-open': mobileOpen }">
      <!-- Riel: secciones como iconos -->
      <nav class="rl-rail" aria-label="Secciones">
        <NuxtLink to="/demo/sidebar" class="rl-logo" title="Volver a los demos">N</NuxtLink>

        <ul class="rl-rail-list">
          <li v-for="s in SECTIONS" :key="s.id" class="tooltip tooltip-right" :data-tip="s.label">
            <button
              class="rl-rail-btn"
              :class="{ 'is-active': section === s.id }"
              :aria-label="s.label"
              :aria-pressed="section === s.id"
              @click="handleSection(s.id)"
            >
              <svg class="rl-icon" viewBox="0 0 24 24"><path :d="ICONS[s.id]" /></svg>
            </button>
          </li>
        </ul>

        <ul class="rl-rail-list rl-rail-bottom">
          <li class="tooltip tooltip-right" :data-tip="theme === 'crm-light' ? 'Tema oscuro' : 'Tema claro'">
            <button class="rl-rail-btn" aria-label="Cambiar tema" @click="handleTheme">
              <svg class="rl-icon" viewBox="0 0 24 24"><path :d="theme === 'crm-light' ? ICONS.moon : ICONS.sun" /></svg>
            </button>
          </li>
          <li class="tooltip tooltip-right" data-tip="Ajustes">
            <button class="rl-rail-btn" aria-label="Ajustes">
              <svg class="rl-icon" viewBox="0 0 24 24"><path :d="ICONS.settings" /></svg>
            </button>
          </li>
          <li class="tooltip tooltip-right" data-tip="Sofía Herrera">
            <span class="rl-me">SH</span>
          </li>
        </ul>
      </nav>

      <!-- Panel contextual de la sección -->
      <aside class="rl-panel bg-base-100" :class="{ 'is-closed': !panelOpen }" :aria-hidden="!panelOpen">
        <div class="rl-panel-inner">
          <header class="rl-panel-head">
            <h2>{{ sectionLabel }}</h2>
            <button class="btn btn-ghost btn-square btn-xs" aria-label="Ocultar panel" @click="panelOpen = false">
              <svg class="rl-icon rl-icon-sm" viewBox="0 0 24 24"><path :d="ICONS.collapse" /></svg>
            </button>
          </header>

          <label class="input input-sm rl-search">
            <svg class="rl-icon rl-icon-sm opacity-50" viewBox="0 0 24 24"><path :d="ICONS.search" /></svg>
            <input v-model="query" type="search" :placeholder="`Buscar en ${sectionLabel.toLowerCase()}…`">
          </label>

          <!-- Pipelines (solo en Deals) -->
          <section v-if="section === 'deals'" class="rl-group">
            <div class="rl-group-head">
              <h3>Pipelines</h3>
              <button class="btn btn-ghost btn-square btn-xs" aria-label="Nuevo pipeline">
                <svg class="rl-icon rl-icon-sm" viewBox="0 0 24 24"><path :d="ICONS.plus" /></svg>
              </button>
            </div>

            <ul class="rl-pipes">
              <li v-for="p in filteredPipelines" :key="p.id">
                <button class="rl-pipe" :class="{ 'is-active': activePipeline === p.id }" @click="activePipeline = p.id">
                  <span class="rl-pipe-row">
                    <span class="rl-dot" :style="{ background: p.color }" />
                    <span class="rl-pipe-name">{{ p.name }}</span>
                    <span class="rl-pipe-count">{{ p.deals }}</span>
                  </span>
                  <span class="rl-pipe-row rl-pipe-meta">
                    <span class="rl-meter"><span :style="{ width: `${(p.value / maxValue) * 100}%`, background: p.color }" /></span>
                    <span>{{ MONEY.format(p.value) }}</span>
                  </span>
                </button>
              </li>
              <li v-if="!filteredPipelines.length" class="rl-empty">Sin resultados</li>
            </ul>
          </section>

          <!-- Vistas guardadas -->
          <section class="rl-group">
            <div class="rl-group-head">
              <h3>Vistas</h3>
            </div>
            <ul class="menu menu-sm w-full p-0">
              <li v-for="v in VIEWS[section]" :key="v.label">
                <a>
                  <span class="truncate">{{ v.label }}</span>
                  <span v-if="v.count" class="badge badge-sm" :class="v.hot ? 'badge-warning badge-soft' : 'badge-ghost'">{{ v.count }}</span>
                </a>
              </li>
            </ul>
          </section>

          <!-- Resumen del pipeline abierto -->
          <footer v-if="section === 'deals'" class="rl-summary">
            <p class="rl-summary-label">{{ current.name }}</p>
            <p class="rl-summary-value">{{ MONEY.format(current.value) }}</p>
            <p class="rl-summary-sub">{{ current.deals }} deals abiertos · 38% ganado este trimestre</p>
          </footer>
        </div>
      </aside>
    </div>

    <!-- Contenido de ejemplo para ver el sidebar en contexto -->
    <main class="rl-content">
      <header class="rl-content-head">
        <button v-if="!panelOpen" class="btn btn-sm btn-ghost rl-reopen" @click="panelOpen = true">
          <svg class="rl-icon rl-icon-sm rl-flip" viewBox="0 0 24 24"><path :d="ICONS.collapse" /></svg>
          Panel
        </button>
        <div>
          <p class="rl-crumb">{{ sectionLabel }}</p>
          <h1>{{ section === 'deals' ? current.name : sectionLabel }}</h1>
        </div>
        <button class="btn btn-primary btn-sm">+ Nuevo</button>
      </header>

      <div class="rl-board">
        <section v-for="(stage, i) in STAGES" :key="stage" class="rl-col">
          <h3>{{ stage }} <span class="badge badge-ghost badge-sm">{{ 4 - i }}</span></h3>
          <div v-for="n in 4 - i" :key="n" class="rl-skel card bg-base-100">
            <span class="rl-bar" style="width: 70%" />
            <span class="rl-bar rl-bar-soft" style="width: 45%" />
          </div>
        </section>
      </div>
    </main>
  </div>
</template>

<style scoped>
.rl-page {
  --rail: 4.25rem;
  --panel: 16rem;

  display: flex;
  min-height: 100vh;
}

.rl-icon {
  width: 1.25rem;
  height: 1.25rem;
  flex-shrink: 0;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.rl-icon-sm {
  width: 1rem;
  height: 1rem;
}

.rl-flip {
  transform: rotate(180deg);
}

/* Navegación = riel + panel */
.rl-nav {
  position: sticky;
  top: 0;
  display: flex;
  height: 100vh;
  flex-shrink: 0;
}

/* Riel: neutral oscuro en ambos temas, para separarlo del panel */
.rl-rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  width: var(--rail);
  padding: 1rem 0;
  background: var(--color-neutral);
  color: var(--color-neutral-content);
}

.rl-logo {
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 0.75rem;
  background: var(--color-primary);
  color: var(--color-primary-content);
  font-weight: 800;
  font-size: 1.0625rem;
}

.rl-rail-list {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.rl-rail-bottom {
  margin-top: auto;
  align-items: center;
}

.rl-rail-btn {
  position: relative;
  display: grid;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: var(--radius-field);
  color: color-mix(in oklab, var(--color-neutral-content) 60%, transparent);
  cursor: pointer;
  transition: background 150ms ease, color 150ms ease;
}

.rl-rail-btn:hover {
  color: var(--color-neutral-content);
  background: color-mix(in oklab, var(--color-neutral-content) 10%, transparent);
}

.rl-rail-btn.is-active {
  color: var(--color-neutral-content);
  background: color-mix(in oklab, var(--color-primary) 35%, transparent);
}

/* Marca de la sección activa en el borde del riel */
.rl-rail-btn.is-active::before {
  content: '';
  position: absolute;
  left: -0.875rem;
  width: 0.25rem;
  height: 1.25rem;
  border-radius: 0 9999px 9999px 0;
  background: var(--color-primary);
}

.rl-me {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  margin-top: 0.25rem;
  border-radius: 9999px;
  background: var(--color-accent);
  color: var(--color-accent-content);
  font-size: 0.75rem;
  font-weight: 700;
}

/* Panel */
.rl-panel {
  width: var(--panel);
  overflow: hidden;
  border-right: 1px solid var(--color-base-300);
  transition: width 220ms ease;
}

.rl-panel.is-closed {
  width: 0;
  border-right-width: 0;
}

.rl-panel-inner {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  width: var(--panel);
  height: 100%;
  padding: 1.125rem 0.875rem;
  overflow-y: auto;
}

.rl-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-inline: 0.25rem;
}

.rl-panel-head h2 {
  font-size: 1.125rem;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.rl-search {
  width: 100%;
}

.rl-group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.375rem;
  padding-inline: 0.25rem;
}

.rl-group-head h3 {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: color-mix(in oklab, var(--color-base-content) 55%, transparent);
}

/* Pipelines con cifras */
.rl-pipes {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.rl-pipe {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  width: 100%;
  padding: 0.5rem 0.625rem;
  border: 1px solid transparent;
  border-radius: var(--radius-field);
  text-align: left;
  cursor: pointer;
  transition: background 150ms ease, border-color 150ms ease;
}

.rl-pipe:hover {
  background: var(--color-base-200);
}

.rl-pipe.is-active {
  border-color: color-mix(in oklab, var(--color-primary) 35%, transparent);
  background: color-mix(in oklab, var(--color-primary) 8%, var(--color-base-100));
}

.rl-pipe-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}

.rl-dot {
  width: 0.5rem;
  height: 0.5rem;
  flex-shrink: 0;
  border-radius: 9999px;
}

.rl-pipe-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.875rem;
  font-weight: 500;
}

.rl-pipe.is-active .rl-pipe-name {
  font-weight: 650;
}

.rl-pipe-count {
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  color: color-mix(in oklab, var(--color-base-content) 55%, transparent);
}

.rl-pipe-meta {
  padding-left: 1rem;
  font-size: 0.6875rem;
  font-variant-numeric: tabular-nums;
  color: color-mix(in oklab, var(--color-base-content) 55%, transparent);
}

.rl-meter {
  flex: 1;
  height: 0.25rem;
  border-radius: 9999px;
  background: var(--color-base-300);
  overflow: hidden;
}

.rl-meter span {
  display: block;
  height: 100%;
  border-radius: inherit;
}

.rl-empty {
  padding: 0.5rem 0.625rem;
  font-size: 0.8125rem;
  color: color-mix(in oklab, var(--color-base-content) 50%, transparent);
}

/* Resumen al pie del panel */
.rl-summary {
  margin-top: auto;
  padding: 1rem;
  border-radius: var(--radius-box);
  background:
    radial-gradient(12rem 6rem at 100% 0%, color-mix(in oklab, var(--color-primary) 22%, transparent), transparent 70%),
    var(--color-base-200);
}

.rl-summary-label {
  font-size: 0.75rem;
  color: color-mix(in oklab, var(--color-base-content) 60%, transparent);
}

.rl-summary-value {
  margin-top: 0.125rem;
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.rl-summary-sub {
  margin-top: 0.25rem;
  font-size: 0.75rem;
  color: color-mix(in oklab, var(--color-base-content) 60%, transparent);
}

/* Contenido de ejemplo */
.rl-content {
  flex: 1;
  min-width: 0;
  padding: 1.5rem;
}

.rl-content-head {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.rl-content-head > div {
  flex: 1;
  min-width: 0;
}

.rl-crumb {
  font-size: 0.75rem;
  color: color-mix(in oklab, var(--color-base-content) 55%, transparent);
}

.rl-content-head h1 {
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.rl-board {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(14rem, 1fr);
  gap: 1rem;
  overflow-x: auto;
}

.rl-col {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
}

.rl-col h3 {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  font-weight: 600;
}

.rl-skel {
  gap: 0.5rem;
  padding: 1rem;
}

.rl-bar {
  display: block;
  height: 0.5rem;
  border-radius: 9999px;
  background: var(--color-base-300);
}

.rl-bar-soft {
  opacity: 0.6;
}

/* Móvil: la navegación entra desde la izquierda */
.rl-topbar,
.rl-overlay {
  display: none;
}

@media (max-width: 767px) {
  .rl-page {
    flex-direction: column;
  }

  .rl-topbar {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 0.75rem;
    border-bottom: 1px solid var(--color-base-300);
  }

  .rl-overlay {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 30;
    background: rgb(0 0 0 / 0.4);
  }

  .rl-nav {
    position: fixed;
    inset: 0 auto 0 0;
    z-index: 40;
    transform: translateX(-100%);
    transition: transform 220ms ease;
  }

  .rl-nav.is-mobile-open {
    transform: none;
  }

  .rl-reopen {
    display: none;
  }
}
</style>
