<script setup lang="ts">
definePageMeta({ layout: false })
useHead({ title: 'Demo · Deal Bento' })

// Datos de ejemplo: esta página es solo una referencia visual, sin base de datos
const stages = ['Lead', 'Contactado', 'Propuesta', 'Negociación', 'Ganado']
const currentStage = ref(3)

const deal = {
  title: 'Licencias anuales + implementación',
  company: 'Nébula Fintech',
  value: 126000000,
  probability: 80,
  closeDate: '15 ene 2027',
  daysLeft: 39,
  owner: 'Diego Paredes',
}

// Evolución del valor estimado durante la negociación (millones)
const valueHistory = [72, 80, 78, 95, 104, 118, 126]

const contact = {
  name: 'Valentina Soto',
  role: 'CFO',
  email: 'vsoto@nebula.finance',
  phone: '+56 2 2345 6789',
}

const nextStep = { title: 'Revisión legal del contrato', when: 'Jueves · 15:30', with: 'Valentina + equipo legal' }

type Activity = { id: number, icon: 'mail' | 'call' | 'move' | 'doc', text: string, when: string }
const activity: Activity[] = [
  { id: 1, icon: 'move', text: 'Pasó a Negociación', when: 'Hoy, 09:12' },
  { id: 2, icon: 'doc', text: 'Contrato marco v3 compartido', when: 'Ayer' },
  { id: 3, icon: 'call', text: 'Llamada con finanzas · 30 min', when: '4 dic' },
  { id: 4, icon: 'mail', text: 'Propuesta económica aceptada', when: '1 dic' },
]

const notes = ref([
  { id: 1, author: 'Diego Paredes', text: 'Piden 10% de descuento si firmamos antes del cierre de año. Lo aprobé hasta 8%.', when: 'Hace 3 h' },
  { id: 2, author: 'Diego Paredes', text: 'El equipo de seguridad ya validó el cuestionario SOC 2.', when: 'Ayer' },
])

const draft = ref('')
function addNote() {
  if (!draft.value.trim()) return
  notes.value.unshift({ id: Date.now(), author: 'Tú', text: draft.value.trim(), when: 'Ahora' })
  draft.value = ''
}

const money = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', notation: 'compact', maximumFractionDigits: 1 })
const moneyFull = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 })
const initials = (name: string) => name.split(' ').map((p) => p[0]).slice(0, 2).join('')

// Anillo de probabilidad (SVG)
const RADIUS = 42
const CIRC = 2 * Math.PI * RADIUS
const ringOffset = computed(() => CIRC * (1 - deal.probability / 100))

// Sparkline: escala los valores a un viewBox de 200x60
const sparkPoints = computed(() => {
  const min = Math.min(...valueHistory)
  const max = Math.max(...valueHistory)
  return valueHistory
    .map((v, i) => `${(i / (valueHistory.length - 1)) * 200},${56 - ((v - min) / (max - min)) * 48}`)
    .join(' ')
})
const growth = Math.round(((valueHistory.at(-1)! - valueHistory[0]!) / valueHistory[0]!) * 100)
</script>

<template>
  <div class="page">
    <div class="shell">
      <!-- Encabezado -->
      <header class="bn-card head">
        <div class="head-main">
          <NuxtLink to="/demo/deal" class="back">← Demos</NuxtLink>
          <h1>{{ deal.title }}</h1>
          <p class="sub">
            <span class="logo">{{ initials(deal.company) }}</span>
            {{ deal.company }}
            <span class="sep">·</span>
            <span class="bn-chip">{{ stages[currentStage] }}</span>
          </p>
        </div>
        <div class="head-actions">
          <button class="bn-btn">Editar</button>
          <button class="bn-btn bn-btn-lost">Perdido</button>
          <button class="bn-btn bn-btn-won">Ganado</button>
        </div>
      </header>

      <!-- Valor -->
      <section class="bn-card value">
        <p class="bn-label">Valor del deal</p>
        <p class="big" :title="moneyFull.format(deal.value)">{{ money.format(deal.value) }}</p>
        <p class="trend">▲ {{ growth }}% desde la primera propuesta</p>
        <svg class="spark" viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="spark-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stop-color="#a78bfa" stop-opacity="0.35" />
              <stop offset="100%" stop-color="#a78bfa" stop-opacity="0" />
            </linearGradient>
          </defs>
          <polygon :points="`0,60 ${sparkPoints} 200,60`" fill="url(#spark-fill)" />
          <polyline :points="sparkPoints" fill="none" stroke="#a78bfa" stroke-width="2" vector-effect="non-scaling-stroke" />
        </svg>
      </section>

      <!-- Probabilidad -->
      <section class="bn-card prob">
        <p class="bn-label">Probabilidad</p>
        <div class="bn-ring">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" :r="RADIUS" class="ring-track" />
            <circle
              cx="50" cy="50" :r="RADIUS" class="ring-fill"
              :stroke-dasharray="CIRC" :stroke-dashoffset="ringOffset"
            />
          </svg>
          <span class="ring-value">{{ deal.probability }}<small>%</small></span>
        </div>
      </section>

      <!-- Cierre -->
      <section class="bn-card close">
        <p class="bn-label">Cierre esperado</p>
        <p class="big">{{ deal.daysLeft }}<small> días</small></p>
        <p class="muted">{{ deal.closeDate }}</p>
      </section>

      <!-- Embudo -->
      <section class="bn-card funnel">
        <p class="bn-label">Etapa</p>
        <ol class="track">
          <li v-for="(stage, i) in stages" :key="stage" :class="{ done: i < currentStage, current: i === currentStage }">
            <button :aria-current="i === currentStage ? 'step' : undefined" @click="currentStage = i">
              <span class="node" />
              <span class="node-label">{{ stage }}</span>
            </button>
          </li>
        </ol>
      </section>

      <!-- Próximo paso -->
      <section class="bn-card next">
        <p class="bn-label">Próximo paso</p>
        <p class="next-title">{{ nextStep.title }}</p>
        <p class="muted">{{ nextStep.when }} · {{ nextStep.with }}</p>
        <button class="bn-btn bn-btn-soft">Reprogramar</button>
      </section>

      <!-- Contacto -->
      <section class="bn-card contact">
        <p class="bn-label">Contacto</p>
        <div class="person">
          <span class="bn-avatar">{{ initials(contact.name) }}</span>
          <div>
            <p class="person-name">{{ contact.name }}</p>
            <p class="muted">{{ contact.role }} · {{ deal.company }}</p>
          </div>
        </div>
        <div class="quick">
          <a :href="`mailto:${contact.email}`" class="pill">Email</a>
          <a :href="`tel:${contact.phone}`" class="pill">Llamar</a>
        </div>
      </section>

      <!-- Actividad -->
      <section class="bn-card activity">
        <p class="bn-label">Actividad</p>
        <ul class="feed">
          <li v-for="item in activity" :key="item.id">
            <span class="icon" :class="`icon-${item.icon}`">
              <svg v-if="item.icon === 'mail'" viewBox="0 0 24 24"><path d="M4 6h16v12H4zM4 7l8 6 8-6" /></svg>
              <svg v-else-if="item.icon === 'call'" viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>
              <svg v-else-if="item.icon === 'move'" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              <svg v-else viewBox="0 0 24 24"><path d="M7 3h7l5 5v13H7zM14 3v5h5" /></svg>
            </span>
            <div class="feed-body">
              <p>{{ item.text }}</p>
              <p class="muted">{{ item.when }}</p>
            </div>
          </li>
        </ul>
      </section>

      <!-- Notas -->
      <section class="bn-card notes">
        <p class="bn-label">Notas</p>
        <form class="composer" @submit.prevent="addNote">
          <input v-model="draft" placeholder="Agregar una nota…">
          <button class="bn-btn bn-btn-accent" :disabled="!draft.trim()">Guardar</button>
        </form>
        <TransitionGroup tag="ul" name="note" class="note-list">
          <li v-for="note in notes" :key="note.id" class="note">
            <p>{{ note.text }}</p>
            <p class="muted">{{ note.author }} · {{ note.when }}</p>
          </li>
        </TransitionGroup>
      </section>
    </div>
  </div>
</template>

<style scoped>
/* Paleta oscura neutra + violeta (marca) y verde (positivo) */
.page {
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
    radial-gradient(60rem 30rem at 85% -10%, rgb(167 139 250 / 0.12), transparent 60%),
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

/* Cuadrícula bento */
.shell {
  display: grid;
  gap: 0.875rem;
  max-width: 80rem;
  margin: 0 auto;
  grid-template-columns: repeat(1, minmax(0, 1fr));
  grid-auto-flow: dense; /* rellena huecos cuando una tarjeta ancha no cabe */
}

@media (min-width: 720px) {
  .shell {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .head,
  .funnel,
  .notes {
    grid-column: span 2;
  }
}

@media (min-width: 1100px) {
  .shell {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .head { grid-column: span 4; }
  .value { grid-column: span 2; }
  .funnel { grid-column: span 2; }
  .activity { grid-column: span 2; grid-row: span 2; }
  .notes { grid-column: span 2; grid-row: span 2; }
}

.bn-card {
  position: relative;
  padding: 1.375rem;
  border: 1px solid var(--line);
  border-radius: 1.25rem;
  background: linear-gradient(180deg, var(--card-hi), var(--card));
  overflow: hidden;
}

.bn-label {
  margin-bottom: 0.75rem;
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--muted);
}

.muted {
  font-size: 0.8125rem;
  color: var(--muted);
}

.big {
  font-size: clamp(2rem, 4vw, 2.75rem);
  font-weight: 650;
  letter-spacing: -0.03em;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.big small {
  font-size: 0.45em;
  font-weight: 500;
  color: var(--muted);
}

/* Botones */
.bn-btn {
  padding: 0.5rem 0.95rem;
  border-radius: 0.75rem;
  border: 1px solid var(--line);
  font-size: 0.875rem;
  font-weight: 500;
  transition: background 150ms ease, border-color 150ms ease, opacity 150ms ease;
}

.bn-btn:hover {
  background: var(--card-hi);
  border-color: #3a3a46;
}

.bn-btn-won {
  background: var(--green);
  border-color: var(--green);
  color: #052e1f;
}

.bn-btn-won:hover {
  background: var(--green);
  opacity: 0.88;
}

.bn-btn-lost:hover {
  border-color: var(--red);
  color: var(--red);
}

.bn-btn-accent {
  background: var(--violet);
  border-color: var(--violet);
  color: #1e1336;
}

.bn-btn-accent:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.bn-btn-soft {
  margin-top: 1rem;
}

/* Encabezado */
.head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1.25rem;
  padding: 1.75rem;
}

.head-main {
  min-width: 0;
}

.back {
  font-size: 0.8125rem;
  color: var(--muted);
  text-decoration: none;
}

.back:hover {
  color: var(--ink);
}

h1 {
  margin-top: 0.75rem;
  font-size: clamp(1.75rem, 3.5vw, 2.5rem);
  font-weight: 650;
  letter-spacing: -0.035em;
  line-height: 1.1;
}

.sub {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.75rem;
  color: var(--muted);
}

.logo {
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

.sep {
  opacity: 0.5;
}

.bn-chip {
  padding: 0.2rem 0.6rem;
  border-radius: 9999px;
  background: rgb(167 139 250 / 0.14);
  color: var(--violet);
  font-size: 0.75rem;
  font-weight: 600;
}

.head-actions {
  display: flex;
  gap: 0.5rem;
}

/* Valor + sparkline */
.value {
  min-height: 11rem;
}

.trend {
  margin-top: 0.625rem;
  font-size: 0.8125rem;
  color: var(--green);
}

.spark {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 45%;
}

/* Anillo de probabilidad */
.bn-ring {
  position: relative;
  width: 7rem;
  margin: 0.25rem auto 0;
}

.bn-ring svg {
  display: block;
  transform: rotate(-90deg);
}

.bn-ring circle {
  fill: none;
  stroke-width: 8;
}

.ring-track {
  stroke: var(--line);
}

.ring-fill {
  stroke: var(--violet);
  stroke-linecap: round;
  transition: stroke-dashoffset 600ms ease;
}

.ring-value {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.625rem;
  font-weight: 650;
}

.ring-value small {
  font-size: 0.6em;
  color: var(--muted);
}

/* Embudo */
.track {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  margin-top: 0.75rem;
  padding: 0;
  list-style: none;
}

.track li {
  position: relative;
}

/* línea que une los nodos */
.track li::before {
  content: '';
  position: absolute;
  top: 0.4375rem;
  left: 0;
  right: 0;
  height: 2px;
  background: var(--line);
}

.track li.done::before,
.track li.current::before {
  background: var(--violet);
}

.track li:first-child::before {
  left: 50%;
}

.track li:last-child::before {
  right: 50%;
}

.track button {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.625rem;
  width: 100%;
}

.node {
  width: 1rem;
  height: 1rem;
  border-radius: 9999px;
  border: 2px solid var(--line);
  background: var(--card);
  transition: all 200ms ease;
}

.done .node {
  border-color: var(--violet);
  background: var(--violet);
}

.current .node {
  border-color: var(--violet);
  box-shadow: 0 0 0 5px rgb(167 139 250 / 0.2);
}

.node-label {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.75rem;
  color: var(--muted);
}

.current .node-label {
  color: var(--ink);
  font-weight: 600;
}

/* Próximo paso */
.next-title {
  font-size: 1.0625rem;
  font-weight: 600;
  line-height: 1.35;
  margin-bottom: 0.375rem;
}

/* Contacto */
.person {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.bn-avatar {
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

.person-name {
  font-weight: 600;
}

.quick {
  display: flex;
  gap: 0.5rem;
  margin-top: 1rem;
}

.pill {
  padding: 0.375rem 0.75rem;
  border: 1px solid var(--line);
  border-radius: 9999px;
  font-size: 0.8125rem;
  color: var(--ink);
  text-decoration: none;
}

.pill:hover {
  border-color: var(--violet);
  color: var(--violet);
}

/* Actividad */
.feed {
  display: flex;
  flex-direction: column;
  gap: 1.125rem;
  padding: 0;
  list-style: none;
}

.feed li {
  display: flex;
  gap: 0.875rem;
}

.icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 0.75rem;
  background: var(--card-hi);
  border: 1px solid var(--line);
}

.icon svg {
  width: 1rem;
  height: 1rem;
  fill: none;
  stroke: var(--muted);
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.icon-move svg {
  stroke: var(--violet);
}

.feed-body p:first-child {
  font-size: 0.9375rem;
}

/* Notas */
.composer {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.composer input {
  flex: 1;
  min-width: 0;
  padding: 0.625rem 0.875rem;
  border: 1px solid var(--line);
  border-radius: 0.75rem;
  background: var(--bg);
  outline: none;
  transition: border-color 150ms ease;
}

.composer input:focus {
  border-color: var(--violet);
}

.composer input::placeholder {
  color: var(--muted);
}

.note-list {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  padding: 0;
  list-style: none;
}

.note {
  padding: 0.875rem 1rem;
  border-radius: 0.875rem;
  background: rgb(255 255 255 / 0.03);
  border: 1px solid var(--line);
}

.note p:first-child {
  font-size: 0.9375rem;
  line-height: 1.55;
  margin-bottom: 0.375rem;
}

.note-enter-active {
  transition: opacity 300ms ease, transform 300ms ease;
}

.note-enter-from {
  opacity: 0;
  transform: translateY(-0.5rem);
}
</style>
