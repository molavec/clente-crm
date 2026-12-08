<script setup lang="ts">
// #############
// Props & emits
// #############
defineProps<{
  deal: BoardDeal
  /** Iniciales del responsable. */
  owner?: string
}>()
</script>

<template>
  <div class="deal-card" role="button" tabindex="0">
    <div class="card-top">
      <h3 :title="deal.title">{{ deal.title }}</h3>
      <span v-if="owner" class="owner">{{ owner }}</span>
    </div>
    <p
      v-if="deal.company || deal.contact"
      class="meta"
      :title="[deal.contact?.name, deal.company?.name].filter(Boolean).join(' · ')"
    >
      {{ deal.company?.name ?? deal.contact?.name }}
    </p>
    <footer class="card-foot">
      <span class="value">{{ formatMoney(deal.value) }}</span>
      <span v-if="deal.expectedCloseDate" class="close">Cierre {{ formatShortDate(deal.expectedCloseDate) }}</span>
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
  border-radius: var(--radius-field);
  background: var(--color-base-100);
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.06);
  cursor: grab;
  transition: border-color 150ms ease;
}

.deal-card:hover,
.deal-card:focus-visible {
  border-color: var(--color-base-300);
  outline: none;
}

.deal-card:active {
  cursor: grabbing;
}

.card-top {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
}

h3 {
  flex: 1;
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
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
  background: var(--color-base-200);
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
  align-items: center;
  justify-content: space-between;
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
  white-space: nowrap;
}
</style>
