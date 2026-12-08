<script setup lang="ts">
definePageMeta({ layout: false })
useHead({ title: 'Demo · Deal Editorial' })

// Datos de ejemplo: esta página es solo una referencia visual, sin base de datos
const stages = ['Nuevo Lead', 'Contactado', 'Propuesta Enviada', 'Negociación', 'Ganado']
const currentStage = ref(2)

const deal = {
  title: 'Rediseño de plataforma e-commerce',
  company: 'Andes Outdoor',
  value: 48500000,
  probability: 65,
  closeDate: '28 feb 2027',
  owner: 'Camila Rojas',
  source: 'Referido',
  created: '12 nov 2026',
  tags: ['Retail', 'Q1', 'Alta prioridad'],
}

const contact = {
  name: 'Martín Fuentes',
  role: 'Head of Digital',
  email: 'martin@andesoutdoor.cl',
  phone: '+56 9 8765 4321',
}

const company = {
  name: 'Andes Outdoor',
  industry: 'Retail deportivo',
  website: 'andesoutdoor.cl',
  employees: '120–250',
}

type Entry = { id: number, kind: 'note' | 'stage' | 'email' | 'call', author: string, text: string, when: string }

const entries = ref<Entry[]>([
  { id: 1, kind: 'note', author: 'Camila Rojas', text: 'Martín confirmó que el presupuesto está aprobado para Q1. Quieren ver un prototipo del checkout antes de firmar.', when: 'Hace 2 horas' },
  { id: 2, kind: 'stage', author: 'Sistema', text: 'Movido de Contactado a Propuesta Enviada', when: 'Ayer' },
  { id: 3, kind: 'email', author: 'Camila Rojas', text: 'Propuesta comercial v2 enviada con el alcance revisado.', when: 'Ayer' },
  { id: 4, kind: 'call', author: 'Camila Rojas', text: 'Llamada de descubrimiento · 45 min. Dolor principal: abandono del carrito en móvil.', when: '3 dic' },
])

const tab = ref<'all' | 'notes'>('all')
const visibleEntries = computed(() => (tab.value === 'notes' ? entries.value.filter((e) => e.kind === 'note') : entries.value))

const draft = ref('')
function addNote() {
  if (!draft.value.trim()) return
  entries.value.unshift({ id: Date.now(), kind: 'note', author: 'Tú', text: draft.value.trim(), when: 'Ahora' })
  draft.value = ''
}

const kindLabel = { note: 'Nota', stage: 'Etapa', email: 'Email', call: 'Llamada' } as const

const money = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 })
const initials = (name: string) => name.split(' ').map((p) => p[0]).slice(0, 2).join('')
</script>

<template>
  <div class="page">
    <nav class="topbar">
      <div class="crumbs">
        <NuxtLink to="/demo/deal">Demos</NuxtLink>
        <span>/</span>
        <span>Pipeline principal</span>
        <span>/</span>
        <span class="crumb-current">{{ deal.title }}</span>
      </div>
      <div class="actions">
        <button class="ed-btn ed-btn-ghost">Editar</button>
        <button class="ed-btn ed-btn-ghost" aria-label="Más acciones">···</button>
        <button class="ed-btn ed-btn-primary">Marcar como ganado</button>
      </div>
    </nav>

    <header class="ed-hero">
      <p class="eyebrow">
        <span class="dot" /> {{ stages[currentStage] }} · {{ deal.company }}
      </p>
      <h1>{{ deal.title }}</h1>

      <dl class="figures">
        <div>
          <dt>Valor</dt>
          <dd class="value">{{ money.format(deal.value) }}</dd>
        </div>
        <div>
          <dt>Probabilidad</dt>
          <dd>{{ deal.probability }}%</dd>
        </div>
        <div>
          <dt>Cierre esperado</dt>
          <dd>{{ deal.closeDate }}</dd>
        </div>
      </dl>

      <ol class="stepper" aria-label="Etapas del pipeline">
        <li
          v-for="(stage, i) in stages"
          :key="stage"
          :class="{ done: i < currentStage, current: i === currentStage }"
        >
          <button @click="currentStage = i">
            <span class="bar" />
            <span class="ed-label">{{ stage }}</span>
          </button>
        </li>
      </ol>
    </header>

    <div class="layout">
      <main class="feed">
        <div class="ed-tabs" role="tablist">
          <button role="tab" :aria-selected="tab === 'all'" @click="tab = 'all'">Actividad</button>
          <button role="tab" :aria-selected="tab === 'notes'" @click="tab = 'notes'">Notas</button>
        </div>

        <form class="composer" @submit.prevent="addNote">
          <textarea v-model="draft" rows="2" placeholder="Escribe una nota sobre este deal…" @keydown.meta.enter="addNote" @keydown.ctrl.enter="addNote" />
          <button class="ed-btn ed-btn-primary" :disabled="!draft.trim()">Guardar</button>
        </form>

        <TransitionGroup tag="ul" name="entry" class="entries">
          <li v-for="entry in visibleEntries" :key="entry.id" class="entry" :class="`entry-${entry.kind}`">
            <span class="kind">{{ kindLabel[entry.kind] }}</span>
            <div class="entry-body">
              <p class="entry-text">{{ entry.text }}</p>
              <p class="entry-meta">{{ entry.author }} · {{ entry.when }}</p>
            </div>
          </li>
        </TransitionGroup>
      </main>

      <aside class="rail">
        <section class="ed-block">
          <h2>Contacto</h2>
          <div class="person">
            <span class="ed-avatar">{{ initials(contact.name) }}</span>
            <div>
              <p class="person-name">{{ contact.name }}</p>
              <p class="muted">{{ contact.role }}</p>
            </div>
          </div>
          <a :href="`mailto:${contact.email}`" class="line-link">{{ contact.email }}</a>
          <a :href="`tel:${contact.phone}`" class="line-link">{{ contact.phone }}</a>
        </section>

        <section class="ed-block">
          <h2>Empresa</h2>
          <p class="person-name">{{ company.name }}</p>
          <dl class="pairs">
            <dt>Industria</dt><dd>{{ company.industry }}</dd>
            <dt>Sitio</dt><dd>{{ company.website }}</dd>
            <dt>Personas</dt><dd>{{ company.employees }}</dd>
          </dl>
        </section>

        <section class="ed-block">
          <h2>Detalles</h2>
          <dl class="pairs">
            <dt>Responsable</dt><dd>{{ deal.owner }}</dd>
            <dt>Origen</dt><dd>{{ deal.source }}</dd>
            <dt>Creado</dt><dd>{{ deal.created }}</dd>
          </dl>
          <ul class="tags">
            <li v-for="tag in deal.tags" :key="tag">{{ tag }}</li>
          </ul>
        </section>
      </aside>
    </div>
  </div>
</template>

<style scoped>
/* Paleta: piedra cálida + un solo acento naranja */
.page {
  --bg: #fafaf9;
  --ink: #1c1917;
  --muted: #78716c;
  --line: #e7e5e4;
  --soft: #f5f5f4;
  --accent: #ea580c;

  min-height: 100vh;
  padding: 0 clamp(1.25rem, 4vw, 4rem) 5rem;
  background: var(--bg);
  color: var(--ink);
  font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  -webkit-font-smoothing: antialiased;
}

button {
  font: inherit;
  color: inherit;
  background: none;
  border: 0;
  cursor: pointer;
}

/* Barra superior */
.topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.25rem 0;
  border-bottom: 1px solid var(--line);
}

.crumbs {
  display: flex;
  gap: 0.5rem;
  min-width: 0;
  font-size: 0.8125rem;
  color: var(--muted);
}

.crumbs a {
  color: inherit;
  text-decoration: none;
}

.crumbs a:hover {
  color: var(--ink);
}

.crumb-current {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--ink);
}

.actions {
  display: flex;
  gap: 0.5rem;
}

.ed-btn {
  padding: 0.5rem 0.875rem;
  border-radius: 0.625rem;
  font-size: 0.875rem;
  font-weight: 500;
  transition: background 150ms ease, opacity 150ms ease;
}

.ed-btn-ghost:hover {
  background: var(--soft);
}

.ed-btn-primary {
  background: var(--ink);
  color: #fff;
}

.ed-btn-primary:hover {
  opacity: 0.88;
}

.ed-btn-primary:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

/* Hero */
.ed-hero {
  max-width: 72rem;
  margin: 0 auto;
  padding: clamp(2.5rem, 6vw, 4.5rem) 0 2.5rem;
}

.eyebrow {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--muted);
}

.dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 9999px;
  background: var(--accent);
}

h1 {
  margin-top: 0.875rem;
  max-width: 22ch;
  font-size: clamp(2.25rem, 5.5vw, 4rem);
  font-weight: 650;
  line-height: 1.02;
  letter-spacing: -0.04em;
}

.figures {
  display: flex;
  flex-wrap: wrap;
  gap: 2.5rem;
  margin-top: 2.25rem;
}

.figures dt {
  font-size: 0.75rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--muted);
}

.figures dd {
  margin-top: 0.25rem;
  font-size: 1.25rem;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.figures .value {
  font-size: 1.75rem;
  font-weight: 650;
  letter-spacing: -0.02em;
}

/* Indicador de etapas segmentado */
.stepper {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.375rem;
  margin-top: 2.75rem;
  padding: 0;
  list-style: none;
}

.stepper button {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  width: 100%;
  text-align: left;
}

.bar {
  height: 0.3125rem;
  border-radius: 9999px;
  background: var(--line);
  transition: background 250ms ease;
}

.ed-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.8125rem;
  color: var(--muted);
}

.stepper .done .bar {
  background: var(--ink);
}

.stepper .current .bar {
  background: var(--accent);
}

.stepper .current .ed-label {
  color: var(--ink);
  font-weight: 600;
}

.stepper button:hover .bar {
  opacity: 0.75;
}

/* Cuerpo */
.layout {
  display: grid;
  gap: 3rem;
  max-width: 72rem;
  margin: 0 auto;
  padding-top: 2.5rem;
  border-top: 1px solid var(--line);
}

@media (min-width: 960px) {
  .layout {
    grid-template-columns: minmax(0, 1fr) 20rem;
    gap: 4rem;
  }
}

.ed-tabs {
  display: flex;
  gap: 1.5rem;
  border-bottom: 1px solid var(--line);
}

.ed-tabs button {
  padding: 0 0 0.75rem;
  margin-bottom: -1px;
  font-size: 0.9375rem;
  color: var(--muted);
  border-bottom: 2px solid transparent;
}

.ed-tabs button[aria-selected='true'] {
  color: var(--ink);
  font-weight: 600;
  border-bottom-color: var(--ink);
}

.composer {
  display: flex;
  align-items: flex-end;
  gap: 0.75rem;
  margin: 1.5rem 0 2rem;
  padding: 0.75rem;
  border: 1px solid var(--line);
  border-radius: 0.875rem;
  background: #fff;
  transition: border-color 150ms ease, box-shadow 150ms ease;
}

.composer:focus-within {
  border-color: #a8a29e;
  box-shadow: 0 0 0 4px rgb(234 88 12 / 0.08);
}

.composer textarea {
  flex: 1;
  resize: none;
  border: 0;
  outline: none;
  background: transparent;
  font: inherit;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--ink);
}

.entries {
  display: flex;
  flex-direction: column;
  padding: 0;
  list-style: none;
}

.entry {
  display: grid;
  grid-template-columns: 5.5rem minmax(0, 1fr);
  gap: 1rem;
  padding: 1.25rem 0;
  border-bottom: 1px solid var(--line);
}

.kind {
  padding-top: 0.125rem;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--muted);
}

.entry-note .kind {
  color: var(--accent);
}

.entry-text {
  font-size: 0.9875rem;
  line-height: 1.6;
}

.entry-stage .entry-text {
  color: var(--muted);
}

.entry-meta {
  margin-top: 0.375rem;
  font-size: 0.8125rem;
  color: var(--muted);
}

.entry-enter-active {
  transition: opacity 300ms ease, transform 300ms ease;
}

.entry-enter-from {
  opacity: 0;
  transform: translateY(-0.5rem);
}

/* Riel lateral */
.rail {
  display: flex;
  flex-direction: column;
  gap: 2.25rem;
}

.ed-block h2 {
  margin-bottom: 0.875rem;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
}

.person {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.875rem;
}

.ed-avatar {
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 9999px;
  background: var(--ink);
  color: #fff;
  font-size: 0.875rem;
  font-weight: 600;
}

.person-name {
  font-weight: 600;
}

.muted {
  font-size: 0.875rem;
  color: var(--muted);
}

.line-link {
  display: block;
  padding: 0.25rem 0;
  font-size: 0.9375rem;
  color: var(--ink);
  text-decoration: none;
}

.line-link:hover {
  color: var(--accent);
}

.pairs {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.5rem 1rem;
  margin-top: 0.5rem;
  font-size: 0.9375rem;
}

.pairs dt {
  color: var(--muted);
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  margin-top: 1rem;
  padding: 0;
  list-style: none;
}

.tags li {
  padding: 0.25rem 0.625rem;
  border: 1px solid var(--line);
  border-radius: 9999px;
  font-size: 0.8125rem;
  color: var(--muted);
}
</style>
