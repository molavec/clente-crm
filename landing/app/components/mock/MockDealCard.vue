<script setup lang="ts">
// #############
// Imports
// #############
import type { MockDeal } from '~/utils/mock-data'

// #############
// Props & emits
// #############
const props = defineProps<{ deal: MockDeal, highlight?: string | null }>()
</script>

<template>
  <div class="deal-card" :class="{ lit: props.highlight === 'card', 'is-hot': props.deal.hot }">
    <div class="card-top">
      <h3 :class="{ lit: props.highlight === 'title' }">{{ props.deal.title }}</h3>
      <span class="owner" :class="{ lit: props.highlight === 'owner' }">{{ props.deal.owner }}</span>
    </div>
    <p class="meta" :class="{ lit: props.highlight === 'company' }">{{ props.deal.company }}</p>
    <footer class="card-foot">
      <span class="value" :class="{ lit: props.highlight === 'value' }">{{ formatMoney(props.deal.value) }}</span>
      <span class="close" :class="{ lit: props.highlight === 'close' }">Cierre {{ props.deal.close }}</span>
    </footer>
  </div>
</template>

<style scoped>
.deal-card {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 0;
  padding: 0.75rem;
  border: 1px solid transparent;
  border-radius: var(--crm-radius-field);
  background: var(--crm-base-100);
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.2);
  cursor: grab;
  transition: border-color 150ms ease, box-shadow 150ms ease;
}

.deal-card:hover {
  border-color: var(--crm-base-300);
}

.deal-card.is-hot {
  border-color: color-mix(in oklab, var(--crm-primary) 55%, transparent);
}

.card-top {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
}

h3 {
  flex: 1;
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.3;
}

.owner {
  display: grid;
  place-items: center;
  width: 1.5rem;
  height: 1.5rem;
  flex-shrink: 0;
  border-radius: 9999px;
  background: var(--crm-base-300);
  font-size: 0.625rem;
  font-weight: 700;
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
  justify-content: space-between;
  gap: 0.5rem;
  margin-top: 0.25rem;
  font-size: 0.75rem;
}

.value {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.close {
  opacity: 0.6;
}

/* Resaltado desde el fragmento de código (LandingWhyVue) */
.lit {
  border-radius: 0.25rem;
  outline: 2px solid var(--crm-primary);
  outline-offset: 2px;
  opacity: 1;
}

.deal-card.lit {
  outline-offset: 3px;
  border-radius: var(--crm-radius-field);
}
</style>
