<script setup lang="ts">
// #############
// Imports
// #############
import { MOCK_DEALS, MOCK_STAGES } from '~/utils/mock-data'

// #############
// Constantes
// #############
const DEAL = MOCK_DEALS[4]!
const NOTES = [
  { who: 'Valentina Rojas', when: 'Hoy, 09:12', text: 'Revisaron la propuesta, piden 10 licencias más.' },
  { who: 'Agente MCP', when: 'Ayer, 18:40', text: 'Demo agendada para el jueves 10:00.' },
]

// #############
// Estado reactivo
// #############
const stageId = ref(DEAL.stageId)

// #############
// Computed
// #############
const probability = computed(() => MOCK_STAGES.find((s) => s.id === stageId.value)?.probability ?? 0)
</script>

<template>
  <MockFrame url="clente-crm.local/deals?deal=5">
    <div class="layout">
      <div class="behind" aria-hidden="true">
        <div v-for="n in 3" :key="n" class="ghost-lane"><i /><i /><i v-if="n !== 2" /></div>
      </div>
      <aside class="drawer">
        <header class="head">
          <div class="title-row">
            <h3>{{ DEAL.title }}</h3>
            <span class="btn-primary">Abrir deal</span>
          </div>
          <p class="sub">{{ DEAL.company }} · {{ DEAL.contact }}</p>
          <MockStageBar v-model="stageId" />
        </header>
        <dl class="figures">
          <div><dt>Monto</dt><dd>{{ formatMoney(DEAL.value) }}</dd></div>
          <div><dt>Probabilidad</dt><dd>{{ probability }}%</dd></div>
          <div><dt>Cierre</dt><dd>{{ DEAL.close }}</dd></div>
        </dl>
        <section class="notes">
          <h4>Notas</h4>
          <article v-for="note in NOTES" :key="note.when" class="note">
            <p class="note-meta"><strong>{{ note.who }}</strong> · {{ note.when }}</p>
            <p>{{ note.text }}</p>
          </article>
        </section>
      </aside>
    </div>
  </MockFrame>
</template>

<style scoped>
.layout {
  position: relative;
  display: flex;
  justify-content: flex-end;
  min-width: 40rem;
  min-height: 26rem;
}

.behind {
  position: absolute;
  inset: 0;
  display: flex;
  gap: 0.75rem;
  padding: 1rem;
  opacity: 0.35;
  filter: blur(1px);
}

.ghost-lane {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  width: 12rem;
}

.ghost-lane i {
  height: 4.5rem;
  border-radius: var(--crm-radius-field);
  background: var(--crm-base-100);
}

.drawer {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  width: 24rem;
  padding: 0.9rem;
  border-left: 1px solid var(--crm-base-300);
  background: var(--crm-base-200);
  box-shadow: -20px 0 40px rgb(0 0 0 / 0.35);
}

.head {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  padding: 0.9rem;
  border: 1px solid var(--crm-base-300);
  border-radius: var(--crm-radius-box);
  background: var(--crm-glow);
}

.title-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
}

h3 {
  font-size: 1.05rem;
  font-weight: 700;
  line-height: 1.25;
}

.btn-primary {
  flex-shrink: 0;
  padding: 0.25rem 0.65rem;
  border-radius: var(--crm-radius-field);
  background: var(--crm-primary);
  color: var(--crm-base-200);
  font-size: 0.72rem;
  font-weight: 600;
}

.sub {
  font-size: 0.75rem;
  opacity: 0.6;
}

.figures {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.5rem;
}

.figures div {
  padding: 0.6rem;
  border: 1px solid var(--crm-base-300);
  border-radius: var(--crm-radius-field);
  background: var(--crm-base-100);
}

dt {
  font-size: 0.68rem;
  opacity: 0.6;
}

dd {
  font-size: 1rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.notes {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

h4 {
  font-size: 0.8rem;
  font-weight: 600;
}

.note {
  padding: 0.6rem 0.7rem;
  border-radius: var(--crm-radius-field);
  background: var(--crm-base-100);
  font-size: 0.78rem;
}

.note-meta {
  margin-bottom: 0.2rem;
  font-size: 0.7rem;
  opacity: 0.6;
}
</style>
