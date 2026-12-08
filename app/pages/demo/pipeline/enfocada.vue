<script setup lang="ts">
// #############
// Composables
// #############
useHead({ title: 'Demo · Tablero enfocado' })

// #############
// Constantes
// #############
// Datos de ejemplo: esta página es solo una referencia visual, sin base de datos.
// Va dentro del layout real (con el sidebar) para ver el ancho que de verdad queda.
type DemoStage = { id: string, name: string, outcome: 'won' | 'lost' | null }
type DemoDeal = { id: number, stage: string, title: string, company: string, contact: string, value: number, close: string, owner: string, hot?: boolean }

const STAGES: DemoStage[] = [
  { id: 'lead', name: 'Nuevo Lead', outcome: null },
  { id: 'contact', name: 'Contactado', outcome: null },
  { id: 'qualified', name: 'Calificado', outcome: null },
  { id: 'proposal', name: 'Propuesta enviada', outcome: null },
  { id: 'demo', name: 'Demo agendada', outcome: null },
  { id: 'negotiation', name: 'Negociación', outcome: null },
  { id: 'won', name: 'Ganado', outcome: 'won' },
  { id: 'lost', name: 'Perdido', outcome: 'lost' },
]

const DEALS: DemoDeal[] = [
  { id: 1, stage: 'lead', title: 'Licencias anuales 2027', company: 'Grupo Andes', contact: 'Paula Rojas', value: 24000000, close: '15 ene', owner: 'SH' },
  { id: 2, stage: 'lead', title: 'Piloto de analítica para retail', company: 'Verde Retail', contact: 'Marco Díaz', value: 8500000, close: '30 ene', owner: 'TN' },
  { id: 3, stage: 'lead', title: 'Renovación de equipos de bodega', company: 'Puerto Sur', contact: 'Inés Vidal', value: 12000000, close: '3 feb', owner: 'SH' },
  { id: 4, stage: 'contact', title: 'Migración a nube y soporte 24/7', company: 'Atlas Logística', contact: 'Tomás Navarro', value: 89000000, close: '20 ene', owner: 'SH', hot: true },
  { id: 5, stage: 'contact', title: 'Integración ERP con facturación', company: 'Minera Norte', contact: 'Rocío Peña', value: 40000000, close: '12 feb', owner: 'TN' },
  { id: 6, stage: 'qualified', title: 'Portal de clientes', company: 'Clínica Alameda', contact: 'Jorge Soto', value: 31000000, close: '28 ene', owner: 'CM' },
  { id: 7, stage: 'qualified', title: 'Capacitación equipo comercial', company: 'Seguros Pacífico', contact: 'Ana Fuentes', value: 6000000, close: '18 ene', owner: 'SH' },
  { id: 8, stage: 'qualified', title: 'Mesa de ayuda externalizada', company: 'Grupo Andes', contact: 'Paula Rojas', value: 18500000, close: '9 feb', owner: 'CM' },
  { id: 9, stage: 'proposal', title: 'App de despacho para conductores', company: 'Atlas Logística', contact: 'Tomás Navarro', value: 52000000, close: '25 ene', owner: 'TN', hot: true },
  { id: 10, stage: 'proposal', title: 'Auditoría de seguridad', company: 'Banco Austral', contact: 'Felipe Lagos', value: 15000000, close: '2 feb', owner: 'SH' },
  { id: 11, stage: 'negotiation', title: 'Plataforma de reservas', company: 'Hoteles Bahía', contact: 'Carla Méndez', value: 67000000, close: '14 ene', owner: 'CM', hot: true },
  { id: 12, stage: 'won', title: 'Renovación soporte 2026', company: 'Puerto Sur', contact: 'Inés Vidal', value: 12000000, close: '2 dic', owner: 'SH' },
  { id: 13, stage: 'won', title: 'Sitio web corporativo', company: 'Clínica Alameda', contact: 'Jorge Soto', value: 9000000, close: '28 nov', owner: 'TN' },
  { id: 14, stage: 'lost', title: 'BI para sucursales', company: 'Verde Retail', contact: 'Marco Díaz', value: 27000000, close: '20 nov', owner: 'CM' },
  { id: 15, stage: 'lead', title: 'Sistema de inventario para tiendas', company: 'Ferretería Central', contact: 'Luis Bravo', value: 14000000, close: '6 feb', owner: 'CM' },
  { id: 16, stage: 'lead', title: 'Chatbot de atención al cliente', company: 'Seguros Pacífico', contact: 'Ana Fuentes', value: 9800000, close: '11 feb', owner: 'TN' },
  { id: 17, stage: 'lead', title: 'Dashboard de ventas regionales', company: 'Minera Norte', contact: 'Rocío Peña', value: 21000000, close: '17 feb', owner: 'SH' },
  { id: 18, stage: 'lead', title: 'Rediseño de intranet', company: 'Banco Austral', contact: 'Felipe Lagos', value: 16500000, close: '20 feb', owner: 'CM' },
  { id: 19, stage: 'lead', title: 'Firma electrónica de contratos', company: 'Hoteles Bahía', contact: 'Carla Méndez', value: 7200000, close: '24 feb', owner: 'TN' },
  { id: 20, stage: 'lead', title: 'Control de flota con GPS', company: 'Atlas Logística', contact: 'Tomás Navarro', value: 33000000, close: '28 feb', owner: 'SH' },
  { id: 21, stage: 'lead', title: 'Programa de fidelización', company: 'Verde Retail', contact: 'Marco Díaz', value: 11000000, close: '4 mar', owner: 'CM' },
  { id: 22, stage: 'qualified', title: 'Agenda médica en línea', company: 'Clínica Alameda', contact: 'Jorge Soto', value: 26000000, close: '5 feb', owner: 'TN' },
  { id: 23, stage: 'qualified', title: 'Respaldo y recuperación de datos', company: 'Puerto Sur', contact: 'Inés Vidal', value: 19000000, close: '13 feb', owner: 'SH' },
  { id: 24, stage: 'qualified', title: 'Facturación electrónica masiva', company: 'Ferretería Central', contact: 'Luis Bravo', value: 8800000, close: '19 feb', owner: 'CM', hot: true },
  { id: 25, stage: 'qualified', title: 'Licencias de ofimática', company: 'Grupo Andes', contact: 'Paula Rojas', value: 12500000, close: '22 feb', owner: 'TN' },
  { id: 26, stage: 'qualified', title: 'Monitoreo de red 24/7', company: 'Banco Austral', contact: 'Felipe Lagos', value: 37000000, close: '27 feb', owner: 'SH' },
  { id: 27, stage: 'qualified', title: 'Tótems de autoatención', company: 'Hoteles Bahía', contact: 'Carla Méndez', value: 23000000, close: '3 mar', owner: 'CM' },
]

const MONEY = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', notation: 'compact', maximumFractionDigits: 1 })

// #############
// Estado reactivo
// #############
/** Etapas contraídas a una franja: las de cierre y las vacías, hasta que se abren con un clic. */
const collapsed = ref(new Set(STAGES.filter((s) => s.outcome || !DEALS.some((d) => d.stage === s.id)).map((s) => s.id)))

// #############
// Computed
// #############
const colors = computed(() => stageColors(STAGES))

const columns = computed(() => STAGES.map((stage) => {
  const deals = DEALS.filter((d) => d.stage === stage.id)
  return { ...stage, deals, total: deals.reduce((n, d) => n + d.value, 0), collapsed: collapsed.value.has(stage.id) }
}))

// #############
// Event handlers
// #############
const handleToggle = (id: string) => {
  const next = new Set(collapsed.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  collapsed.value = next
}
</script>

<template>
  <div>
    <header class="head">
      <div>
        <NuxtLink to="/demo/pipeline" class="back">← Demos del tablero</NuxtLink>
        <h1>Enfocada</h1>
        <p class="lead">Las etapas de cierre y las vacías se contraen a una franja vertical; las abiertas con deals se reparten el ancho. Clic en una franja (o en el título) la abre o la cierra.</p>
      </div>
    </header>

    <AppScrollArea axis="x" bar="start" class="kanban" viewport-class="board">
      <section
        v-for="col in columns"
        :key="col.id"
        class="column"
        :class="{ 'is-collapsed': col.collapsed, 'is-lost': col.outcome === 'lost' }"
        :style="{ '--stage': colors[col.id] }"
      >
        <!-- Contraída: franja con el nombre vertical -->
        <button v-if="col.collapsed" type="button" class="strip" :title="`Abrir ${col.name}`" @click="handleToggle(col.id)">
          <span class="strip-count">{{ col.deals.length }}</span>
          <span class="strip-name">{{ col.name }}</span>
          <span class="strip-total">{{ MONEY.format(col.total) }}</span>
        </button>

        <template v-else>
          <header class="col-head">
            <button type="button" class="col-title" :title="`Contraer ${col.name}`" @click="handleToggle(col.id)">
              <h2>{{ col.name }}</h2>
              <span class="col-count">{{ col.deals.length }}</span>
            </button>
            <p class="col-total">{{ MONEY.format(col.total) }}</p>
          </header>

          <AppScrollArea class="col-scroll" viewport-class="col-viewport">
            <article v-for="deal in col.deals" :key="deal.id" class="card" :class="{ 'is-hot': deal.hot }">
              <h3>{{ deal.title }}</h3>
              <p class="meta">{{ deal.company }} · {{ deal.contact }}</p>
              <footer class="card-foot">
                <span class="value">{{ MONEY.format(deal.value) }}</span>
                <span class="close">{{ deal.close }}</span>
                <span class="owner">{{ deal.owner }}</span>
              </footer>
            </article>
            <p v-if="!col.deals.length" class="empty">Sin deals</p>
          </AppScrollArea>
        </template>
      </section>
    </AppScrollArea>
  </div>
</template>

<style scoped>
.head {
  margin-bottom: 1rem;
}

.back {
  font-size: 0.8125rem;
  opacity: 0.6;
}

.head h1 {
  font-size: 1.5rem;
  font-weight: 700;
}

.lead {
  max-width: 44rem;
  font-size: 0.875rem;
  opacity: 0.7;
}

.kanban :deep(.board) {
  display: flex;
  gap: 0.5rem;
  padding-top: 0.75rem;
}

.column {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  min-width: 12.5rem;
  max-height: calc(100dvh - 13rem);
  border-top: 3px solid var(--stage);
  border-radius: var(--radius-box);
  background: var(--color-base-100);
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.05);
  transition: flex-basis 250ms ease;
}

.column.is-collapsed {
  flex: 0 0 2.75rem;
  min-width: 2.75rem;
}

/* Franja contraída */
.strip {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 0;
  cursor: pointer;
  border-radius: inherit;
  transition: background 150ms ease;
}

.strip:hover {
  background: var(--color-base-200);
}

.strip-name {
  writing-mode: vertical-rl;
  font-size: 0.8125rem;
  font-weight: 600;
  white-space: nowrap;
}

.strip-count {
  display: grid;
  place-items: center;
  min-width: 1.5rem;
  height: 1.5rem;
  border-radius: 9999px;
  background: var(--stage);
  color: var(--color-success-content);
  font-size: 0.6875rem;
  font-weight: 700;
}

/* Sobre el rojo de Perdido va su texto claro */
.is-lost .strip-count {
  color: var(--color-error-content);
}

.strip-total {
  writing-mode: vertical-rl;
  font-size: 0.6875rem;
  opacity: 0.55;
}

/* Abierta */
.col-head {
  padding: 0.625rem 0.75rem 0.5rem;
}

.col-title {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  width: 100%;
  text-align: left;
  cursor: pointer;
}

.col-title h2 {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.8125rem;
  font-weight: 600;
}

.col-count {
  font-size: 0.75rem;
  opacity: 0.5;
}

.col-total {
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  opacity: 0.6;
}

.col-scroll {
  flex: 1;
}

.col-scroll :deep(.col-viewport) {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  padding: 0 0.5rem 0.5rem;
}

.card {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  padding: 0.625rem 0.75rem;
  border: 1px solid var(--color-base-300);
  border-radius: var(--radius-field);
  background: var(--color-base-200);
  cursor: grab;
  transition: background 150ms ease;
}

.card:hover {
  background: var(--color-base-300);
}

.card.is-hot {
  border-color: color-mix(in oklab, var(--color-primary) 55%, transparent);
}

.card h3 {
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.3;
}

.meta {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.75rem;
  opacity: 0.6;
}

.card-foot {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.25rem;
  font-size: 0.75rem;
}

.value {
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}

.close {
  opacity: 0.6;
}

.owner {
  display: grid;
  place-items: center;
  width: 1.375rem;
  height: 1.375rem;
  margin-left: auto;
  border-radius: 9999px;
  background: var(--color-base-100);
  font-size: 0.625rem;
  font-weight: 700;
}

.empty {
  padding: 1rem 0;
  font-size: 0.75rem;
  text-align: center;
  opacity: 0.4;
}
</style>
