<script setup lang="ts">
// #############
// Imports
// #############
import { MOCK_STAGES } from '~/utils/mock-data'

// #############
// Constantes
// #############
const PEOPLE = ['Valentina Rojas', 'Martín Silva', 'Ana Torres', 'Jorge Díaz', 'Paula Vega', 'Raúl Núñez']
// Deals por etapa (monto) de la empresa de ejemplo
const BY_STAGE: Record<string, number> = { new: 5000, contacted: 12000, proposal: 31200, won: 120000, lost: 8000 }
const FIGURES = [
  { label: 'Pipeline abierto', value: '$48.200' },
  { label: 'Ganado', value: '$120.000' },
  { label: 'Contactos', value: '6' },
]

// #############
// Computed
// #############
const total = computed(() => Object.values(BY_STAGE).reduce((s, v) => s + v, 0))
</script>

<template>
  <MockFrame url="clente-crm.local/companies/andes-logistica">
    <div class="page">
      <header class="head">
        <span class="logo">AL</span>
        <div class="title">
          <p class="crumbs">Empresas /</p>
          <h3>Andes Logística</h3>
          <p class="sub"><UIcon name="i-lucide-truck" /> Logística y transporte · Santiago, Chile</p>
        </div>
        <dl class="figures">
          <div v-for="f in FIGURES" :key="f.label">
            <dt>{{ f.label }}</dt>
            <dd>{{ f.value }}</dd>
          </div>
        </dl>
      </header>
      <section class="block">
        <h4>Contactos</h4>
        <div class="stack">
          <span v-for="(p, i) in PEOPLE" :key="p" class="avatar" :style="{ zIndex: PEOPLE.length - i }" :title="p">{{ initials(p) }}</span>
          <span class="more">Valentina, Martín y 4 más</span>
        </div>
      </section>
      <section class="block">
        <h4>Deals por etapa</h4>
        <div class="bar">
          <span
            v-for="stage in MOCK_STAGES"
            :key="stage.id"
            class="seg"
            :style="{ flexGrow: BY_STAGE[stage.id], background: stageColor(stage.id) }"
            :title="`${stage.name}: ${formatMoney(BY_STAGE[stage.id] ?? 0)}`"
          />
        </div>
        <ul class="legend">
          <li v-for="stage in MOCK_STAGES" :key="stage.id">
            <i :style="{ background: stageColor(stage.id) }" />
            {{ stage.name }} <strong>{{ Math.round(((BY_STAGE[stage.id] ?? 0) / total) * 100) }}%</strong>
          </li>
        </ul>
      </section>
    </div>
  </MockFrame>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  min-width: 40rem;
  padding: 1rem;
}

.head {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1.1rem;
  border: 1px solid var(--crm-base-300);
  border-radius: var(--crm-radius-box);
  background: var(--crm-glow);
}

.logo {
  display: grid;
  place-items: center;
  width: 3.25rem;
  height: 3.25rem;
  flex-shrink: 0;
  border-radius: 0.9rem;
  background: var(--crm-base-300);
  color: var(--crm-primary);
  font-size: 1.1rem;
  font-weight: 800;
}

.title {
  flex: 1;
}

.crumbs {
  font-size: 0.7rem;
  opacity: 0.5;
}

h3 {
  font-size: 1.25rem;
  font-weight: 700;
}

.sub {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.75rem;
  opacity: 0.65;
}

.figures {
  display: flex;
  gap: 1.5rem;
}

dt {
  font-size: 0.68rem;
  opacity: 0.6;
}

dd {
  font-size: 1.15rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.block {
  padding: 0.9rem 1rem;
  border: 1px solid var(--crm-base-300);
  border-radius: var(--crm-radius-box);
  background: var(--crm-base-100);
}

h4 {
  margin-bottom: 0.6rem;
  font-size: 0.75rem;
  font-weight: 600;
  opacity: 0.7;
}

.stack {
  display: flex;
  align-items: center;
}

.avatar {
  position: relative;
  display: grid;
  place-items: center;
  width: 2.1rem;
  height: 2.1rem;
  margin-left: -0.5rem;
  border: 2px solid var(--crm-base-100);
  border-radius: 9999px;
  background: linear-gradient(135deg, var(--crm-primary), #0ea5e9);
  color: var(--crm-base-200);
  font-size: 0.68rem;
  font-weight: 800;
  transition: transform 150ms ease;
}

.avatar:first-child {
  margin-left: 0;
}

.avatar:hover {
  transform: translateY(-3px);
}

.more {
  margin-left: 0.75rem;
  font-size: 0.75rem;
  opacity: 0.65;
}

.bar {
  display: flex;
  gap: 3px;
  height: 0.75rem;
}

.seg {
  border-radius: 9999px;
}

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 1rem;
  margin-top: 0.6rem;
  font-size: 0.72rem;
}

.legend li {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  opacity: 0.85;
}

.legend i {
  width: 0.55rem;
  height: 0.55rem;
  border-radius: 9999px;
}
</style>
