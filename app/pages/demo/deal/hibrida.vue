<script setup lang="ts">
definePageMeta({ layout: false })
useHead({ title: 'Demo · Deal Híbrida' })

// Datos de ejemplo: esta página es solo una referencia visual, sin base de datos
const stages = ['Nuevo Lead', 'Contactado', 'Propuesta Enviada', 'Negociación', 'Ganado']
const currentStage = ref(3)

const deal = {
  title: 'Migración a nube y soporte 24/7',
  company: 'Atlas Logística',
  value: 89000000,
  probability: 70,
  closeDate: '20 ene 2027',
  daysLeft: 44,
  owner: 'Sofía Herrera',
  source: 'Evento',
  created: '28 oct 2026',
  tags: ['Infraestructura', 'Q1', 'Renovable'],
}

const contact = {
  name: 'Tomás Navarro',
  role: 'CTO',
  email: 'tnavarro@atlaslog.cl',
  phone: '+56 9 7654 3210',
}

const company = {
  name: 'Atlas Logística',
  industry: 'Transporte y logística',
  website: 'atlaslog.cl',
  employees: '500–1000',
}

type Entry = { id: number, kind: 'note' | 'stage' | 'email' | 'call', author: string, text: string, when: string }

const entries = ref<Entry[]>([
  { id: 1, kind: 'note', author: 'Sofía Herrera', text: 'Tomás quiere migrar primero el sistema de tracking. El resto puede esperar a marzo.', when: 'Hace 1 hora' },
  { id: 2, kind: 'stage', author: 'Sistema', text: 'Movido de Propuesta Enviada a Negociación', when: 'Ayer' },
  { id: 3, kind: 'call', author: 'Sofía Herrera', text: 'Llamada con compras · 25 min. Piden pago en 3 cuotas.', when: '5 dic' },
  { id: 4, kind: 'email', author: 'Sofía Herrera', text: 'Arquitectura propuesta y SLA enviados.', when: '2 dic' },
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

const money = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', notation: 'compact', maximumFractionDigits: 1 })
const moneyFull = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 })
const initials = (name: string) => name.split(' ').map((p) => p[0]).slice(0, 2).join('')
</script>

<template>
  <div class="hb-page">
    <div class="hb-shell">
      <!-- Encabezado al estilo Bento + cifras en la misma fila + barra de etapas -->
      <header class="hb-card hb-head">
        <NuxtLink to="/demo/deal" class="hb-back">← Demos</NuxtLink>

        <!-- Fila 1: nombre + cifras -->
        <div class="hb-row">
          <h1>{{ deal.title }}</h1>
          <dl class="hb-figures">
            <div>
              <dt>Probabilidad</dt>
              <dd>{{ deal.probability }}%</dd>
            </div>
            <div>
              <dt>Cierre</dt>
              <dd>{{ deal.daysLeft }} días</dd>
              <dd class="hb-muted">{{ deal.closeDate }}</dd>
            </div>
            <div>
              <dt>Valor</dt>
              <dd class="hb-value" :title="moneyFull.format(deal.value)">{{ money.format(deal.value) }}</dd>
            </div>
          </dl>
        </div>

        <!-- Fila 2: empresa + acciones -->
        <div class="hb-row hb-row-2">
          <p class="hb-sub">
            <span class="hb-logo">{{ initials(deal.company) }}</span>
            {{ deal.company }}
            <span class="hb-sep">·</span>
            <span class="hb-chip">{{ stages[currentStage] }}</span>
          </p>
          <div class="hb-actions">
            <button class="hb-btn">Editar</button>
            <button class="hb-btn hb-btn-lost">Perdido</button>
            <button class="hb-btn hb-btn-won">Ganado</button>
          </div>
        </div>

        <ol class="hb-stepper" aria-label="Etapas del pipeline">
          <li v-for="(stage, i) in stages" :key="stage" :class="{ done: i < currentStage, current: i === currentStage }">
            <button :aria-current="i === currentStage ? 'step' : undefined" @click="currentStage = i">
              <span class="hb-bar" />
              <span class="hb-step-label">{{ stage }}</span>
            </button>
          </li>
        </ol>
      </header>

      <div class="hb-layout">
        <!-- Columna izquierda: contacto, empresa y detalles en una sola tarjeta -->
        <aside class="hb-card hb-side">
          <section>
            <h2>Contacto</h2>
            <div class="hb-person">
              <span class="hb-avatar">{{ initials(contact.name) }}</span>
              <div>
                <p class="hb-strong">{{ contact.name }}</p>
                <p class="hb-muted">{{ contact.role }}</p>
              </div>
            </div>
            <div class="hb-quick">
              <a :href="`mailto:${contact.email}`" class="hb-pill">Email</a>
              <a :href="`tel:${contact.phone}`" class="hb-pill">Llamar</a>
            </div>
            <p class="hb-muted hb-mono">{{ contact.email }}<br>{{ contact.phone }}</p>
          </section>

          <section>
            <h2>Empresa</h2>
            <p class="hb-strong">{{ company.name }}</p>
            <dl class="hb-pairs">
              <dt>Industria</dt><dd>{{ company.industry }}</dd>
              <dt>Sitio</dt><dd>{{ company.website }}</dd>
              <dt>Personas</dt><dd>{{ company.employees }}</dd>
            </dl>
          </section>

          <section>
            <h2>Detalles</h2>
            <dl class="hb-pairs">
              <dt>Responsable</dt><dd>{{ deal.owner }}</dd>
              <dt>Origen</dt><dd>{{ deal.source }}</dd>
              <dt>Creado</dt><dd>{{ deal.created }}</dd>
            </dl>
            <ul class="hb-tags">
              <li v-for="tag in deal.tags" :key="tag">{{ tag }}</li>
            </ul>
          </section>
        </aside>

        <!-- Columna principal: actividad y notas -->
        <main class="hb-card hb-feed">
          <div class="hb-tabs" role="tablist">
            <button role="tab" :aria-selected="tab === 'all'" @click="tab = 'all'">Actividad</button>
            <button role="tab" :aria-selected="tab === 'notes'" @click="tab = 'notes'">Notas</button>
          </div>

          <form class="hb-composer" @submit.prevent="addNote">
            <input v-model="draft" placeholder="Escribe una nota sobre este deal…">
            <button class="hb-btn hb-btn-accent" :disabled="!draft.trim()">Guardar</button>
          </form>

          <TransitionGroup tag="ul" name="hb-entry" class="hb-entries">
            <li v-for="entry in visibleEntries" :key="entry.id" class="hb-entry" :class="`kind-${entry.kind}`">
              <span class="hb-kind">{{ kindLabel[entry.kind] }}</span>
              <div>
                <p class="hb-entry-text">{{ entry.text }}</p>
                <p class="hb-muted">{{ entry.author }} · {{ entry.when }}</p>
              </div>
            </li>
          </TransitionGroup>
        </main>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Piel de Bento: oscura, tarjetas con borde suave, violeta + verde */
.hb-page {
  --bg: #0b0b0f;
  --card: #15151b;
  --card-hi: #1c1c24;
  --line: #26262f;
  --ink: #ededf2;
  --muted: #8b8b98;
  --violet: #a78bfa;
  --green: #34d399;
  --red: #f87171;

  min-height: 100vh;
  padding: clamp(1rem, 3vw, 2.5rem);
  background:
    radial-gradient(60rem 30rem at 15% -10%, rgb(167 139 250 / 0.12), transparent 60%),
    var(--bg);
  color: var(--ink);
  font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  -webkit-font-smoothing: antialiased;
}

button,
input {
  font: inherit;
  color: inherit;
}

button {
  cursor: pointer;
  background: none;
  border: 0;
}

.hb-shell {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
  max-width: 76rem;
  margin: 0 auto;
}

.hb-card {
  padding: 1.5rem;
  border: 1px solid var(--line);
  border-radius: 1.25rem;
  background: linear-gradient(180deg, var(--card-hi), var(--card));
}

.hb-muted {
  font-size: 0.8125rem;
  color: var(--muted);
}

.hb-strong {
  font-weight: 600;
}

/* Botones */
.hb-btn {
  padding: 0.5rem 0.95rem;
  border: 1px solid var(--line);
  border-radius: 0.75rem;
  font-size: 0.875rem;
  font-weight: 500;
  transition: background 150ms ease, border-color 150ms ease, opacity 150ms ease;
}

.hb-btn:hover {
  background: var(--card-hi);
  border-color: #3a3a46;
}

.hb-btn-won {
  background: var(--green);
  border-color: var(--green);
  color: #052e1f;
}

.hb-btn-won:hover {
  background: var(--green);
  opacity: 0.88;
}

.hb-btn-lost:hover {
  border-color: var(--red);
  color: var(--red);
}

.hb-btn-accent {
  background: var(--violet);
  border-color: var(--violet);
  color: #1e1336;
}

.hb-btn-accent:hover {
  background: var(--violet);
  opacity: 0.88;
}

.hb-btn-accent:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

/* Encabezado (Bento): título a la izquierda, cifras y acciones en la misma fila */
.hb-head {
  padding: 1.75rem;
}

.hb-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem 2.5rem;
}

.hb-row h1 {
  flex: 1 1 22rem;
  min-width: 0;
}

.hb-row-2 {
  align-items: center;
  margin-top: 1rem;
}

.hb-back {
  font-size: 0.8125rem;
  color: var(--muted);
  text-decoration: none;
}

.hb-back:hover {
  color: var(--ink);
}

h1 {
  margin-top: 0.75rem;
  font-size: clamp(1.75rem, 3.5vw, 2.5rem);
  font-weight: 650;
  line-height: 1.1;
  letter-spacing: -0.035em;
}

.hb-sub {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  color: var(--muted);
}

.hb-sep {
  opacity: 0.5;
}

.hb-logo {
  display: grid;
  place-items: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 0.4rem;
  background: var(--ink);
  color: var(--bg);
  font-size: 0.625rem;
  font-weight: 700;
}

.hb-chip {
  padding: 0.2rem 0.6rem;
  border-radius: 9999px;
  background: rgb(167 139 250 / 0.14);
  color: var(--violet);
  font-size: 0.75rem;
  font-weight: 600;
}

/* Cifras separadas por líneas verticales */
.hb-figures {
  display: grid;
  grid-template-columns: repeat(3, auto); /* siempre una fila, también en móvil */
}

.hb-figures > div {
  padding: 0 clamp(0.875rem, 2vw, 1.5rem);
  border-left: 1px solid var(--line);
}

.hb-figures > div:first-child {
  padding-left: 0;
  border-left: 0;
}

.hb-figures > div:last-child {
  padding-right: 0;
}

.hb-figures dt {
  font-size: 0.75rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--muted);
}

.hb-figures dd {
  margin-top: 0.25rem;
  font-size: 1.25rem;
  font-weight: 600;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.hb-figures .hb-value {
  font-size: clamp(1.375rem, 3vw, 1.75rem);
  letter-spacing: -0.02em;
  line-height: 1.1;
}

.hb-figures dd.hb-muted {
  margin-top: 0.125rem;
  font-size: 0.75rem;
  font-weight: 400;
}

.hb-actions {
  display: flex;
  gap: 0.5rem;
}

/* Etapas segmentadas */
.hb-stepper {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.375rem;
  margin-top: 1.75rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--line);
  list-style: none;
}

.hb-stepper button {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  width: 100%;
  text-align: left;
}

.hb-bar {
  height: 0.3125rem;
  border-radius: 9999px;
  background: var(--line);
  transition: background 250ms ease, box-shadow 250ms ease;
}

.hb-step-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.8125rem;
  color: var(--muted);
}

.hb-stepper .done .hb-bar {
  background: rgb(167 139 250 / 0.55);
}

.hb-stepper .current .hb-bar {
  background: var(--violet);
  box-shadow: 0 0 12px rgb(167 139 250 / 0.6);
}

.hb-stepper .current .hb-step-label {
  color: var(--ink);
  font-weight: 600;
}

/* Cuerpo: tarjeta lateral a la izquierda + actividad */
.hb-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr); /* sin esto la columna crece con el contenido y desborda en móvil */
  gap: 0.875rem;
  align-items: start;
}

@media (min-width: 960px) {
  .hb-layout {
    grid-template-columns: 20rem minmax(0, 1fr);
  }

  .hb-side {
    position: sticky;
    top: 1.5rem;
  }
}

.hb-side {
  display: flex;
  flex-direction: column;
}

.hb-side section + section {
  margin-top: 1.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--line);
}

.hb-side h2 {
  margin-bottom: 0.875rem;
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--muted);
}

.hb-person {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.hb-avatar {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 9999px;
  background: linear-gradient(135deg, var(--violet), #6d28d9);
  color: #fff;
  font-size: 0.875rem;
  font-weight: 600;
}

.hb-quick {
  display: flex;
  gap: 0.5rem;
  margin: 1rem 0 0.75rem;
}

.hb-pill {
  padding: 0.375rem 0.75rem;
  border: 1px solid var(--line);
  border-radius: 9999px;
  font-size: 0.8125rem;
  color: var(--ink);
  text-decoration: none;
}

.hb-pill:hover {
  border-color: var(--violet);
  color: var(--violet);
}

.hb-mono {
  line-height: 1.6;
  word-break: break-all;
}

.hb-pairs {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.5rem 1rem;
  margin-top: 0.5rem;
  font-size: 0.875rem;
}

.hb-pairs dt {
  color: var(--muted);
}

.hb-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  margin-top: 1rem;
  padding: 0;
  list-style: none;
}

.hb-tags li {
  padding: 0.25rem 0.625rem;
  border-radius: 9999px;
  background: rgb(255 255 255 / 0.05);
  border: 1px solid var(--line);
  font-size: 0.75rem;
  color: var(--muted);
}

/* Actividad */
.hb-tabs {
  display: inline-flex;
  gap: 0.25rem;
  padding: 0.25rem;
  border: 1px solid var(--line);
  border-radius: 0.875rem;
  background: var(--bg);
}

.hb-tabs button {
  padding: 0.4rem 0.9rem;
  border-radius: 0.625rem;
  font-size: 0.875rem;
  color: var(--muted);
  transition: background 150ms ease, color 150ms ease;
}

.hb-tabs button[aria-selected='true'] {
  background: var(--card-hi);
  color: var(--ink);
  font-weight: 600;
}

.hb-composer {
  display: flex;
  gap: 0.5rem;
  margin: 1.25rem 0 0.5rem;
}

.hb-composer input {
  flex: 1;
  min-width: 0;
  padding: 0.625rem 0.875rem;
  border: 1px solid var(--line);
  border-radius: 0.75rem;
  background: var(--bg);
  outline: none;
  transition: border-color 150ms ease;
}

.hb-composer input:focus {
  border-color: var(--violet);
}

.hb-composer input::placeholder {
  color: var(--muted);
}

.hb-entries {
  display: flex;
  flex-direction: column;
  padding: 0;
  list-style: none;
}

.hb-entry {
  display: grid;
  grid-template-columns: 5.5rem minmax(0, 1fr);
  gap: 1rem;
  padding: 1.125rem 0;
  border-bottom: 1px solid var(--line);
}

.hb-entry:last-child {
  border-bottom: 0;
}

.hb-kind {
  align-self: start;
  justify-self: start;
  padding: 0.15rem 0.5rem;
  border-radius: 0.4rem;
  background: rgb(255 255 255 / 0.05);
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--muted);
}

.kind-note .hb-kind {
  background: rgb(167 139 250 / 0.14);
  color: var(--violet);
}

.kind-stage .hb-kind {
  background: rgb(52 211 153 / 0.12);
  color: var(--green);
}

.hb-entry-text {
  margin-bottom: 0.25rem;
  font-size: 0.9375rem;
  line-height: 1.55;
}

.kind-stage .hb-entry-text {
  color: var(--muted);
}

.hb-entry-enter-active {
  transition: opacity 300ms ease, transform 300ms ease;
}

.hb-entry-enter-from {
  opacity: 0;
  transform: translateY(-0.5rem);
}
</style>
