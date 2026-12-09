<script setup lang="ts">
// #############
// Composables
// #############
definePageMeta({ layout: false })
useHead({ title: 'Demo · Sidebar Agrupada' })

// #############
// Constantes
// #############
// Datos de ejemplo: esta página es solo una referencia visual, sin base de datos
const ICONS = {
  deals: 'M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v6h-4z',
  activity: 'M3 12h4l3-8 4 16 3-8h4',
  contacts: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20a8 8 0 0 1 16 0',
  companies: 'M4 20V6l8-3v17M12 9h8v11M8 8v.01M8 12v.01M8 16v.01M16 13v.01M16 17v.01M2 20h20',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  plus: 'M12 5v14M5 12h14',
  chevron: 'M9 6l6 6-6 6',
  updown: 'M8 9l4-4 4 4M8 15l4 4 4-4',
  collapse: 'M15 6l-6 6 6 6',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  menu: 'M4 6h16M4 12h16M4 18h16',
} as const

const PIPELINES = [
  { id: 'p1', name: 'Ventas B2B', deals: 23 },
  { id: 'p2', name: 'Renovaciones', deals: 11 },
  { id: 'p3', name: 'Partners', deals: 6 },
  { id: 'p4', name: 'Proyectos especiales con nombre largo', deals: 2 },
]

const DIRECTORY = [
  { id: 'contacts', label: 'Contactos', icon: ICONS.contacts, count: 248 },
  { id: 'companies', label: 'Empresas', icon: ICONS.companies, count: 86 },
] as const

const FAVORITES = [
  { id: 'f1', title: 'Migración a nube y soporte 24/7', company: 'Atlas Logística', stage: 'Negociación' },
  { id: 'f2', title: 'Licencias anuales 2027', company: 'Grupo Andes', stage: 'Propuesta' },
  { id: 'f3', title: 'Piloto de analítica', company: 'Verde Retail', stage: 'Contactado' },
]

const STAGES = ['Nuevo Lead', 'Contactado', 'Propuesta', 'Negociación']

// #############
// Estado reactivo
// #############
const theme = ref<'crm-light' | 'crm-dark'>('crm-light')
const collapsed = ref(false)
const mobileOpen = ref(false)
const dealsOpen = ref(true)
/** Ítem activo: un pipeline (p1…), una entrada del directorio, 'activity' o un favorito. */
const active = ref('p1')

// #############
// Computed
// #############
const activeLabel = computed(() =>
  PIPELINES.find((p) => p.id === active.value)?.name
  ?? DIRECTORY.find((d) => d.id === active.value)?.label
  ?? FAVORITES.find((f) => f.id === active.value)?.title
  ?? 'Actividad',
)

const dealsActive = computed(() => PIPELINES.some((p) => p.id === active.value))

// #############
// Funciones
// #############
const initials = (name: string) => name.split(' ').map((p) => p[0]).slice(0, 2).join('')

// #############
// Event handlers
// #############
// Contraído no hay submenú: el ícono de Deals abre el primer pipeline
const handleDeals = () => {
  if (collapsed.value) active.value = PIPELINES[0]!.id
  else dealsOpen.value = !dealsOpen.value
}

const handleTheme = () => {
  theme.value = theme.value === 'crm-light' ? 'crm-dark' : 'crm-light'
}
</script>

<template>
  <div class="ag-page bg-base-200 text-base-content" :data-theme="theme">
    <!-- Barra superior solo en móvil -->
    <header class="ag-topbar bg-base-100">
      <button class="btn btn-ghost btn-square btn-sm" aria-label="Abrir menú" @click="mobileOpen = true">
        <svg class="ag-icon" viewBox="0 0 24 24"><path :d="ICONS.menu" /></svg>
      </button>
      <span class="font-semibold">Clente CRM</span>
    </header>

    <div v-if="mobileOpen" class="ag-overlay" @click="mobileOpen = false" />

    <aside class="ag-side bg-base-100" :class="{ 'is-collapsed': collapsed, 'is-mobile-open': mobileOpen }">
      <!-- Espacio de trabajo -->
      <button class="ag-workspace">
        <span class="ag-ws-logo">N</span>
        <span class="ag-ws-text ag-hide">
          <span class="ag-ws-name">Clente CRM</span>
          <span class="ag-ws-team">Equipo Ventas</span>
        </span>
        <svg class="ag-icon ag-icon-sm ag-hide opacity-50" viewBox="0 0 24 24"><path :d="ICONS.updown" /></svg>
      </button>

      <!-- Búsqueda + acción principal -->
      <div class="ag-actions">
        <button class="ag-search" :class="{ 'tooltip tooltip-right': collapsed }" data-tip="Buscar">
          <svg class="ag-icon ag-icon-sm" viewBox="0 0 24 24"><path :d="ICONS.search" /></svg>
          <span class="ag-hide">Buscar…</span>
          <span class="ag-hide ag-kbd"><kbd class="kbd kbd-xs">Ctrl</kbd><kbd class="kbd kbd-xs">K</kbd></span>
        </button>
        <button class="btn btn-primary btn-sm ag-new" :class="{ 'btn-square tooltip tooltip-right': collapsed }" data-tip="Nuevo deal">
          <svg class="ag-icon ag-icon-sm" viewBox="0 0 24 24"><path :d="ICONS.plus" /></svg>
          <span class="ag-hide">Nuevo deal</span>
        </button>
      </div>

      <nav class="ag-nav">
        <!-- Ventas -->
        <section class="ag-group">
          <h3 class="ag-group-title">Ventas</h3>
          <ul>
            <li>
              <button
                class="ag-item"
                :class="{ 'is-parent-active': dealsActive, 'tooltip tooltip-right': collapsed }"
                data-tip="Deals"
                :aria-expanded="!collapsed && dealsOpen"
                @click="handleDeals"
              >
                <svg class="ag-icon" viewBox="0 0 24 24"><path :d="ICONS.deals" /></svg>
                <span class="ag-label ag-hide">Deals</span>
                <svg class="ag-icon ag-icon-sm ag-chev ag-hide" :class="{ 'is-open': dealsOpen }" viewBox="0 0 24 24"><path :d="ICONS.chevron" /></svg>
              </button>

              <!-- Pipelines como árbol con guía vertical -->
              <ul v-show="dealsOpen && !collapsed" class="ag-tree">
                <li v-for="p in PIPELINES" :key="p.id">
                  <button class="ag-sub" :class="{ 'is-active': active === p.id }" @click="active = p.id">
                    <span class="ag-label">{{ p.name }}</span>
                    <span class="ag-count">{{ p.deals }}</span>
                  </button>
                </li>
                <li>
                  <button class="ag-sub ag-sub-new">+ Nuevo pipeline</button>
                </li>
              </ul>
            </li>
            <li>
              <button class="ag-item" :class="{ 'is-active': active === 'activity', 'tooltip tooltip-right': collapsed }" data-tip="Actividad" @click="active = 'activity'">
                <svg class="ag-icon" viewBox="0 0 24 24"><path :d="ICONS.activity" /></svg>
                <span class="ag-label ag-hide">Actividad</span>
                <span class="badge badge-primary badge-sm ag-hide">3</span>
                <span v-if="collapsed" class="ag-ping" />
              </button>
            </li>
          </ul>
        </section>

        <!-- Directorio -->
        <section class="ag-group">
          <h3 class="ag-group-title">Directorio</h3>
          <ul>
            <li v-for="d in DIRECTORY" :key="d.id">
              <button class="ag-item" :class="{ 'is-active': active === d.id, 'tooltip tooltip-right': collapsed }" :data-tip="d.label" @click="active = d.id">
                <svg class="ag-icon" viewBox="0 0 24 24"><path :d="d.icon" /></svg>
                <span class="ag-label ag-hide">{{ d.label }}</span>
                <span class="ag-count ag-hide">{{ d.count }}</span>
              </button>
            </li>
          </ul>
        </section>

        <!-- Favoritos -->
        <section class="ag-group">
          <h3 class="ag-group-title">Favoritos</h3>
          <ul>
            <li v-for="f in FAVORITES" :key="f.id">
              <button class="ag-item ag-fav" :class="{ 'is-active': active === f.id, 'tooltip tooltip-right': collapsed }" :data-tip="f.title" @click="active = f.id">
                <span class="ag-fav-logo">{{ initials(f.company) }}</span>
                <span class="ag-fav-text ag-hide">
                  <span class="ag-label">{{ f.title }}</span>
                  <span class="ag-fav-meta">{{ f.company }} · {{ f.stage }}</span>
                </span>
              </button>
            </li>
          </ul>
        </section>
      </nav>

      <!-- Pie: usuario, tema y contraer -->
      <footer class="ag-foot">
        <div class="ag-user">
          <span class="ag-avatar">SH</span>
          <span class="ag-user-text ag-hide">
            <span class="ag-user-name">Sofía Herrera</span>
            <span class="ag-user-role">Ejecutiva comercial</span>
          </span>
        </div>
        <div class="ag-foot-btns">
          <button class="btn btn-ghost btn-square btn-sm" :aria-label="theme === 'crm-light' ? 'Tema oscuro' : 'Tema claro'" @click="handleTheme">
            <svg class="ag-icon ag-icon-sm" viewBox="0 0 24 24"><path :d="theme === 'crm-light' ? ICONS.moon : ICONS.sun" /></svg>
          </button>
          <button class="btn btn-ghost btn-square btn-sm ag-collapse-btn" :aria-label="collapsed ? 'Expandir menú' : 'Contraer menú'" @click="collapsed = !collapsed">
            <svg class="ag-icon ag-icon-sm" :class="{ 'ag-flip': collapsed }" viewBox="0 0 24 24"><path :d="ICONS.collapse" /></svg>
          </button>
        </div>
      </footer>
    </aside>

    <!-- Contenido de ejemplo para ver el sidebar en contexto -->
    <main class="ag-content">
      <header class="ag-content-head">
        <div>
          <NuxtLink to="/demo/sidebar" class="ag-crumb">← Demos de sidebar</NuxtLink>
          <h1>{{ activeLabel }}</h1>
        </div>
      </header>

      <div class="ag-board">
        <section v-for="(stage, i) in STAGES" :key="stage" class="ag-col">
          <h3>{{ stage }} <span class="badge badge-ghost badge-sm">{{ 4 - i }}</span></h3>
          <div v-for="n in 4 - i" :key="n" class="ag-skel card bg-base-100">
            <span class="ag-bar" style="width: 70%" />
            <span class="ag-bar ag-bar-soft" style="width: 45%" />
          </div>
        </section>
      </div>
    </main>
  </div>
</template>

<style scoped>
.ag-page {
  display: flex;
  min-height: 100vh;
}

.ag-icon {
  width: 1.125rem;
  height: 1.125rem;
  flex-shrink: 0;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.ag-icon-sm {
  width: 1rem;
  height: 1rem;
}

.ag-flip {
  transform: rotate(180deg);
}

/* Sidebar */
.ag-side {
  position: sticky;
  top: 0;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 16.5rem;
  height: 100vh;
  flex-shrink: 0;
  padding: 0.875rem 0.75rem;
  border-right: 1px solid var(--color-base-300);
  transition: width 220ms ease;
}

.ag-side.is-collapsed {
  width: 4.25rem;
}

.ag-side.is-collapsed .ag-hide,
.ag-side.is-collapsed .ag-group-title {
  display: none;
}

/* Espacio de trabajo */
.ag-workspace {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  width: 100%;
  padding: 0.375rem;
  border-radius: var(--radius-field);
  text-align: left;
  cursor: pointer;
}

.ag-workspace:hover {
  background: var(--color-base-200);
}

.ag-ws-logo {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  flex-shrink: 0;
  border-radius: 0.625rem;
  background: linear-gradient(135deg, var(--color-primary), var(--color-secondary));
  color: var(--color-primary-content);
  font-weight: 800;
}

.ag-ws-text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  line-height: 1.2;
}

.ag-ws-name {
  font-size: 0.9375rem;
  font-weight: 700;
}

.ag-ws-team {
  font-size: 0.75rem;
  color: color-mix(in oklab, var(--color-base-content) 55%, transparent);
}

/* Búsqueda + nuevo */
.ag-actions {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.ag-search {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  height: 2rem;
  padding: 0 0.625rem;
  border: 1px solid var(--color-base-300);
  border-radius: var(--radius-field);
  background: var(--color-base-200);
  font-size: 0.8125rem;
  color: color-mix(in oklab, var(--color-base-content) 55%, transparent);
  cursor: pointer;
  transition: border-color 150ms ease;
}

.ag-search:hover {
  border-color: color-mix(in oklab, var(--color-base-content) 25%, transparent);
}

.ag-kbd {
  display: flex;
  gap: 0.125rem;
  margin-left: auto;
}

.ag-new {
  justify-content: flex-start;
}

.is-collapsed .ag-search {
  justify-content: center;
  padding: 0;
}

.is-collapsed .ag-new {
  width: 100%;
  justify-content: center;
}

/* Navegación */
.ag-nav {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 1.25rem;
  min-height: 0;
  overflow-y: auto;
  margin-inline: -0.25rem;
  padding-inline: 0.25rem;
}

/* Contraído no hace falta scroll y así los tooltips no se recortan */
.is-collapsed .ag-nav {
  overflow: visible;
}

.ag-group > ul {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
}

.ag-group-title {
  margin-bottom: 0.375rem;
  padding-inline: 0.625rem;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: color-mix(in oklab, var(--color-base-content) 50%, transparent);
}

/* Contraído: un separador sustituye al título del grupo */
.is-collapsed .ag-group + .ag-group {
  padding-top: 1rem;
  border-top: 1px solid var(--color-base-300);
}

.ag-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.625rem;
  width: 100%;
  min-height: 2.25rem;
  padding: 0.375rem 0.625rem;
  border-radius: var(--radius-field);
  font-size: 0.875rem;
  text-align: left;
  color: color-mix(in oklab, var(--color-base-content) 80%, transparent);
  cursor: pointer;
  transition: background 150ms ease, color 150ms ease;
}

.ag-item:hover {
  background: var(--color-base-200);
  color: var(--color-base-content);
}

.ag-item.is-active {
  background: color-mix(in oklab, var(--color-primary) 12%, transparent);
  color: var(--color-primary);
  font-weight: 600;
}

.ag-item.is-parent-active {
  color: var(--color-base-content);
  font-weight: 600;
}

.is-collapsed .ag-item {
  justify-content: center;
  padding-inline: 0;
}

.is-collapsed .ag-item.is-parent-active {
  background: color-mix(in oklab, var(--color-primary) 12%, transparent);
  color: var(--color-primary);
}

.ag-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ag-count {
  font-size: 0.75rem;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: color-mix(in oklab, var(--color-base-content) 50%, transparent);
}

.ag-chev {
  opacity: 0.5;
  transition: transform 180ms ease;
}

.ag-chev.is-open {
  transform: rotate(90deg);
}

/* Punto de aviso cuando está contraído (reemplaza la badge) */
.ag-ping {
  position: absolute;
  top: 0.375rem;
  right: 0.75rem;
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 9999px;
  background: var(--color-primary);
  box-shadow: 0 0 0 2px var(--color-base-100);
}

/* Árbol de pipelines */
.ag-tree {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  margin: 0.125rem 0 0.25rem 1.1875rem;
  padding-left: 0.75rem;
  border-left: 1px solid var(--color-base-300);
}

.ag-sub {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.3125rem 0.625rem;
  border-radius: var(--radius-field);
  font-size: 0.8125rem;
  text-align: left;
  color: color-mix(in oklab, var(--color-base-content) 70%, transparent);
  cursor: pointer;
  transition: background 150ms ease, color 150ms ease;
}

.ag-sub:hover {
  background: var(--color-base-200);
  color: var(--color-base-content);
}

.ag-sub.is-active {
  background: color-mix(in oklab, var(--color-primary) 12%, transparent);
  color: var(--color-primary);
  font-weight: 600;
}

/* La guía del árbol se pinta del color primario en el pipeline activo */
.ag-sub.is-active::before {
  content: '';
  position: absolute;
  left: calc(-0.75rem - 1px);
  top: 0.25rem;
  bottom: 0.25rem;
  width: 2px;
  border-radius: 9999px;
  background: var(--color-primary);
}

.ag-sub.is-active .ag-count {
  color: inherit;
}

.ag-sub-new {
  color: color-mix(in oklab, var(--color-base-content) 50%, transparent);
}

/* Favoritos */
.ag-fav {
  padding-block: 0.3125rem;
}

.ag-fav-logo {
  display: grid;
  place-items: center;
  width: 1.5rem;
  height: 1.5rem;
  flex-shrink: 0;
  border-radius: 0.375rem;
  background: var(--color-base-200);
  border: 1px solid var(--color-base-300);
  font-size: 0.625rem;
  font-weight: 700;
  color: var(--color-base-content);
}

.ag-fav.is-active .ag-fav-logo {
  border-color: color-mix(in oklab, var(--color-primary) 40%, transparent);
  color: var(--color-primary);
}

.ag-fav-text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  line-height: 1.25;
}

.ag-fav-text .ag-label {
  font-size: 0.8125rem;
}

.ag-fav-meta {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.6875rem;
  font-weight: 400;
  color: color-mix(in oklab, var(--color-base-content) 50%, transparent);
}

/* Pie */
.ag-foot {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--color-base-300);
}

.is-collapsed .ag-foot {
  flex-direction: column;
}

.ag-user {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 0.625rem;
  min-width: 0;
}

.ag-avatar {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  flex-shrink: 0;
  border-radius: 9999px;
  background: var(--color-accent);
  color: var(--color-accent-content);
  font-size: 0.75rem;
  font-weight: 700;
}

.ag-user-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.2;
}

.ag-user-name {
  font-size: 0.8125rem;
  font-weight: 600;
}

.ag-user-role {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.6875rem;
  color: color-mix(in oklab, var(--color-base-content) 55%, transparent);
}

.ag-foot-btns {
  display: flex;
  gap: 0.125rem;
}

.is-collapsed .ag-foot-btns {
  flex-direction: column;
}

/* Contenido de ejemplo */
.ag-content {
  flex: 1;
  min-width: 0;
  padding: 1.5rem;
}

.ag-content-head {
  margin-bottom: 1.5rem;
}

.ag-crumb {
  font-size: 0.75rem;
  color: color-mix(in oklab, var(--color-base-content) 55%, transparent);
}

.ag-crumb:hover {
  color: var(--color-base-content);
}

.ag-content-head h1 {
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.ag-board {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(14rem, 1fr);
  gap: 1rem;
  overflow-x: auto;
}

.ag-col {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
}

.ag-col h3 {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  font-weight: 600;
}

.ag-skel {
  gap: 0.5rem;
  padding: 1rem;
}

.ag-bar {
  display: block;
  height: 0.5rem;
  border-radius: 9999px;
  background: var(--color-base-300);
}

.ag-bar-soft {
  opacity: 0.6;
}

/* Móvil: el sidebar entra desde la izquierda (siempre expandido) */
.ag-topbar,
.ag-overlay {
  display: none;
}

@media (max-width: 767px) {
  .ag-page {
    flex-direction: column;
  }

  .ag-topbar {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 0.75rem;
    border-bottom: 1px solid var(--color-base-300);
  }

  .ag-overlay {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 30;
    background: rgb(0 0 0 / 0.4);
  }

  .ag-side {
    position: fixed;
    inset: 0 auto 0 0;
    z-index: 40;
    transform: translateX(-100%);
    transition: transform 220ms ease;
  }

  .ag-side.is-mobile-open {
    transform: none;
  }

  .ag-collapse-btn {
    display: none;
  }
}
</style>
