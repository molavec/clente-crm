<script setup lang="ts">
// #############
// Composables
// #############
definePageMeta({ layout: false })
useHead({ title: 'Demo · Colores Tinta y menta' })

// #############
// Constantes
// #############
// Variante "Tinta y menta": el azul noche de Nuxt es el color principal (botones sobrios)
// y el verde queda como acento para lo activo, el foco y lo positivo.
// Cada paleta se aplica como variables de daisyUI (--color-*) sobre el contenedor,
// así los componentes de daisyUI (btn, badge, input, menu…) toman estos colores.
type Mode = 'light' | 'dark'

const PALETTES: Record<Mode, Record<string, string>> = {
  light: {
    'base-100': '#ffffff',
    'base-200': '#f1f5f9',
    'base-300': '#dfe5ee',
    'base-content': '#020420',
    'primary': '#020420',
    'primary-content': '#ffffff',
    'secondary': '#475569',
    'secondary-content': '#ffffff',
    'accent': '#00c16a',
    'accent-content': '#020420',
    'neutral': '#0b1030',
    'neutral-content': '#dfe5ee',
    'info': '#0ea5e9',
    'info-content': '#ffffff',
    'success': '#00a35a',
    'success-content': '#ffffff',
    'warning': '#f59e0b',
    'warning-content': '#020420',
    'error': '#f43f5e',
    'error-content': '#ffffff',
  },
  dark: {
    'base-100': '#111633',
    'base-200': '#080b24',
    'base-300': '#252c4d',
    'base-content': '#e2e8f0',
    'primary': '#f1f5f9',
    'primary-content': '#020420',
    'secondary': '#94a3b8',
    'secondary-content': '#020420',
    'accent': '#00dc82',
    'accent-content': '#020420',
    'neutral': '#020420',
    'neutral-content': '#e2e8f0',
    'info': '#38bdf8',
    'info-content': '#020420',
    'success': '#00dc82',
    'success-content': '#020420',
    'warning': '#fbbf24',
    'warning-content': '#020420',
    'error': '#fb7185',
    'error-content': '#020420',
  },
}

/** Colores que se muestran como muestras (el resto son sus "-content"). */
const SWATCHES = ['primary', 'secondary', 'accent', 'neutral', 'base-100', 'base-200', 'base-300', 'base-content', 'info', 'success', 'warning', 'error']

const PIPELINES = [
  { name: 'Ventas B2B', count: 23, value: '$412 M', active: true },
  { name: 'Renovaciones', count: 11, value: '$128 M' },
  { name: 'Partners', count: 6, value: '$54 M' },
]

type DemoDeal = { title: string, company: string, value: string, tag?: string, hot?: boolean, outcome?: 'won' | 'lost' }

const COLUMNS: { stage: string, deals: DemoDeal[] }[] = [
  {
    stage: 'Contactado',
    deals: [
      { title: 'Licencias anuales 2027', company: 'Grupo Andes', value: '$24 M', tag: 'Q1' },
      { title: 'Piloto de analítica', company: 'Verde Retail', value: '$8,5 M' },
    ],
  },
  {
    stage: 'Negociación',
    deals: [
      { title: 'Migración a nube y soporte 24/7', company: 'Atlas Logística', value: '$89 M', tag: 'Prioridad', hot: true },
    ],
  },
  {
    stage: 'Cerrados',
    deals: [
      { title: 'Renovación soporte', company: 'Puerto Sur', value: '$12 M', outcome: 'won' },
      { title: 'Integración ERP', company: 'Minera Norte', value: '$40 M', outcome: 'lost' },
    ],
  },
]

// #############
// Estado reactivo
// #############
const mode = ref<Mode>('dark')

// #############
// Computed
// #############
const themeVars = computed(() => ({
  'color-scheme': mode.value,
  ...Object.fromEntries(Object.entries(PALETTES[mode.value]).map(([k, v]) => [`--color-${k}`, v])),
}))
</script>

<template>
  <div class="cl-page" :style="themeVars">
    <div class="cl-shell">
      <!-- Encabezado -->
      <header class="cl-head">
        <div>
          <NuxtLink to="/demo/colors" class="cl-back">← Demos de colores</NuxtLink>
          <h1>Tinta y menta</h1>
          <p class="cl-lead">Azul noche como color principal y el verde como acento: botones sobrios y el verde solo para lo activo y lo positivo.</p>
        </div>
        <div class="join">
          <button class="btn btn-sm join-item" :class="mode === 'light' ? 'btn-primary' : 'btn-ghost'" @click="mode = 'light'">Claro</button>
          <button class="btn btn-sm join-item" :class="mode === 'dark' ? 'btn-primary' : 'btn-ghost'" @click="mode = 'dark'">Oscuro</button>
        </div>
      </header>

      <!-- Paleta -->
      <section class="cl-palette">
        <div v-for="key in SWATCHES" :key="key" class="cl-swatch">
          <span class="cl-chip" :style="{ background: PALETTES[mode][key], color: PALETTES[mode][`${key}-content`] ?? PALETTES[mode]['base-content'] }">Aa</span>
          <span class="cl-swatch-name">{{ key }}</span>
          <span class="cl-swatch-hex">{{ PALETTES[mode][key] }}</span>
        </div>
      </section>

      <!-- Vista previa de la app -->
      <section class="cl-app">
        <nav class="cl-rail">
          <span class="cl-logo">N</span>
          <span class="cl-rail-item is-active"><span /></span>
          <span class="cl-rail-item"><span /></span>
          <span class="cl-rail-item"><span /></span>
        </nav>

        <aside class="cl-panel">
          <h2>Deals</h2>
          <p class="cl-label">Pipelines</p>
          <ul class="cl-pipes">
            <li v-for="p in PIPELINES" :key="p.name" :class="{ 'is-active': p.active }">
              <span class="cl-pipe-name">{{ p.name }}</span>
              <span class="cl-pipe-count">{{ p.count }}</span>
              <span class="cl-pipe-value">{{ p.value }}</span>
            </li>
          </ul>
          <div class="cl-summary">
            <p class="cl-label">Ventas B2B</p>
            <p class="cl-summary-value">$412 M</p>
            <p class="cl-muted">23 abiertos · 9 ganados</p>
          </div>
        </aside>

        <main class="cl-main">
          <div class="cl-toolbar">
            <h3>Ventas B2B</h3>
            <input class="input input-sm cl-search" placeholder="Buscar deals…">
            <button class="btn btn-sm btn-ghost">Filtros</button>
            <button class="btn btn-sm btn-primary">+ Nuevo deal</button>
          </div>

          <div class="cl-stats">
            <div class="cl-stat">
              <p class="cl-label">Valor abierto</p>
              <p class="cl-stat-value">$412 M</p>
              <p class="cl-trend">▲ 12% vs mes anterior</p>
            </div>
            <div class="cl-stat">
              <p class="cl-label">Tasa de cierre</p>
              <p class="cl-stat-value">38%</p>
              <progress class="progress progress-accent" value="38" max="100" />
            </div>
            <div class="cl-stat">
              <p class="cl-label">Cierran este mes</p>
              <p class="cl-stat-value">5</p>
              <p class="cl-muted">2 vencidos</p>
            </div>
          </div>

          <div class="cl-board">
            <section v-for="col in COLUMNS" :key="col.stage" class="cl-col">
              <h4>{{ col.stage }} <span class="badge badge-sm badge-ghost">{{ col.deals.length }}</span></h4>
              <article v-for="d in col.deals" :key="d.title" class="cl-card" :class="{ 'is-hot': d.hot }">
                <p class="cl-card-title">{{ d.title }}</p>
                <p class="cl-muted">{{ d.company }}</p>
                <div class="cl-card-foot">
                  <span class="cl-card-value">{{ d.value }}</span>
                  <span v-if="d.outcome === 'won'" class="badge badge-sm badge-success">Ganado</span>
                  <span v-else-if="d.outcome === 'lost'" class="badge badge-sm badge-error">Perdido</span>
                  <span v-else-if="d.tag" class="badge badge-sm" :class="d.hot ? 'badge-accent' : 'badge-outline'">{{ d.tag }}</span>
                </div>
              </article>
            </section>
          </div>

          <div class="cl-controls">
            <div role="alert" class="alert alert-info alert-soft">El deal "Piloto de analítica" lleva 7 días sin actividad.</div>
            <label class="cl-inline"><input type="checkbox" class="toggle toggle-accent toggle-sm" checked> Avisos por correo</label>
            <label class="cl-inline"><input type="checkbox" class="checkbox checkbox-accent checkbox-sm" checked> Solo mis deals</label>
            <a class="link link-primary">Ver todos los deals</a>
          </div>
        </main>
      </section>
    </div>
  </div>
</template>

<style scoped>
.cl-page {
  min-height: 100vh;
  padding: clamp(1rem, 3vw, 2.5rem);
  background:
    radial-gradient(50rem 24rem at 85% -10%, color-mix(in oklab, var(--color-accent) 14%, transparent), transparent 60%),
    var(--color-base-200);
  color: var(--color-base-content);
  transition: background-color 200ms ease, color 200ms ease;
}

.cl-shell {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  max-width: 76rem;
  margin: 0 auto;
}

.cl-muted {
  font-size: 0.75rem;
  color: color-mix(in oklab, var(--color-base-content) 55%, transparent);
}

.cl-label {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: color-mix(in oklab, var(--color-base-content) 55%, transparent);
}

/* Encabezado */
.cl-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
}

.cl-back {
  font-size: 0.8125rem;
  color: color-mix(in oklab, var(--color-base-content) 55%, transparent);
}

.cl-back:hover {
  color: var(--color-accent);
}

.cl-head h1 {
  margin-top: 0.25rem;
  font-size: clamp(2rem, 4vw, 2.75rem);
  font-weight: 700;
  letter-spacing: -0.03em;
}

.cl-lead {
  max-width: 34rem;
  color: color-mix(in oklab, var(--color-base-content) 70%, transparent);
}

/* Paleta */
.cl-palette {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
  gap: 0.75rem;
}

.cl-swatch {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  padding: 0.5rem;
  border: 1px solid var(--color-base-300);
  border-radius: var(--radius-box);
  background: var(--color-base-100);
}

.cl-chip {
  display: grid;
  place-items: center;
  height: 3rem;
  margin-bottom: 0.375rem;
  border-radius: calc(var(--radius-box) - 0.375rem);
  box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--color-base-content) 10%, transparent);
  font-weight: 700;
}

.cl-swatch-name {
  font-size: 0.8125rem;
  font-weight: 600;
}

.cl-swatch-hex {
  font-family: ui-monospace, monospace;
  font-size: 0.75rem;
  color: color-mix(in oklab, var(--color-base-content) 55%, transparent);
}

/* Vista previa de la app */
.cl-app {
  display: grid;
  grid-template-columns: 3.5rem 14rem minmax(0, 1fr);
  min-height: 32rem;
  overflow: hidden;
  border: 1px solid var(--color-base-300);
  border-radius: var(--radius-box);
  background: var(--color-base-200);
}

.cl-rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: 0.875rem 0;
  background: var(--color-neutral);
}

.cl-logo {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border-radius: 0.625rem;
  background: var(--color-accent);
  color: var(--color-accent-content);
  font-weight: 800;
}

.cl-rail-item {
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2rem;
  border-radius: var(--radius-field);
}

.cl-rail-item span {
  width: 1rem;
  height: 1rem;
  border: 1.75px solid color-mix(in oklab, var(--color-neutral-content) 55%, transparent);
  border-radius: 0.25rem;
}

.cl-rail-item.is-active {
  background: color-mix(in oklab, var(--color-accent) 22%, transparent);
}

.cl-rail-item.is-active span {
  border-color: var(--color-accent);
}

.cl-panel {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1rem 0.75rem;
  border-right: 1px solid var(--color-base-300);
  background: var(--color-base-100);
}

.cl-panel h2 {
  font-size: 1.0625rem;
  font-weight: 700;
}

.cl-pipes {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.cl-pipes li {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.125rem 0.5rem;
  padding: 0.5rem 0.625rem;
  border: 1px solid transparent;
  border-radius: var(--radius-field);
  font-size: 0.8125rem;
}

.cl-pipes li.is-active {
  border-color: color-mix(in oklab, var(--color-accent) 40%, transparent);
  background: color-mix(in oklab, var(--color-accent) 10%, var(--color-base-100));
}

.cl-pipe-name {
  font-weight: 500;
}

.is-active .cl-pipe-name {
  font-weight: 650;
}

.cl-pipe-count,
.cl-pipe-value {
  font-size: 0.75rem;
  color: color-mix(in oklab, var(--color-base-content) 55%, transparent);
}

.cl-pipe-value {
  grid-column: 1 / -1;
}

.cl-summary {
  margin-top: auto;
  padding: 0.875rem;
  border-radius: var(--radius-box);
  background:
    radial-gradient(10rem 5rem at 100% 0%, color-mix(in oklab, var(--color-accent) 25%, transparent), transparent 70%),
    var(--color-base-200);
}

.cl-summary-value {
  font-size: 1.375rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

/* Contenido */
.cl-main {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1rem 1.25rem;
  min-width: 0;
}

.cl-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.cl-toolbar h3 {
  flex: 1;
  font-size: 1.25rem;
  font-weight: 700;
}

.cl-search {
  width: 12rem;
}

.cl-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: 0.75rem;
}

.cl-stat {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.875rem 1rem;
  border: 1px solid var(--color-base-300);
  border-radius: var(--radius-box);
  background: var(--color-base-100);
}

.cl-stat-value {
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.cl-trend {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-success);
}

.cl-board {
  display: grid;
  grid-template-columns: repeat(3, minmax(12rem, 1fr));
  gap: 0.75rem;
  overflow-x: auto;
}

.cl-col {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.cl-col h4 {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.8125rem;
  font-weight: 600;
}

.cl-card {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  padding: 0.75rem 0.875rem;
  border: 1px solid var(--color-base-300);
  border-radius: var(--radius-field);
  background: var(--color-base-100);
}

.cl-card.is-hot {
  border-color: color-mix(in oklab, var(--color-accent) 55%, transparent);
  box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-accent) 12%, transparent);
}

.cl-card-title {
  font-size: 0.875rem;
  font-weight: 600;
}

.cl-card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 0.5rem;
}

.cl-card-value {
  font-size: 0.875rem;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}

.cl-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1.25rem;
  font-size: 0.875rem;
}

.cl-controls .alert {
  flex: 1 1 100%;
}

.cl-inline {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

@media (max-width: 767px) {
  .cl-app {
    grid-template-columns: 3.5rem minmax(0, 1fr);
  }

  .cl-panel {
    display: none;
  }
}
</style>
