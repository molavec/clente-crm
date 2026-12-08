<script setup lang="ts">
// #############
// Props & emits
// #############
defineProps<{ deal: BoardDeal }>()
</script>

<template>
  <div class="deal-card card bg-base-200 border border-base-300" role="button" tabindex="0">
    <div class="card-body p-3 gap-1">
      <h3 class="font-medium text-sm leading-snug line-clamp-2" :title="deal.title">{{ deal.title }}</h3>
      <p
        v-if="deal.contact"
        class="text-xs opacity-70 truncate"
        :title="deal.company ? `${deal.contact.name} · ${deal.company.name}` : deal.contact.name"
      >
        {{ deal.contact.name }}<span v-if="deal.company"> · {{ deal.company.name }}</span>
      </p>
      <div class="mt-1.5">
        <span class="badge badge-ghost badge-xs font-mono">{{ formatMoney(deal.value) }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.deal-card {
  min-width: 0;
  cursor: grab;
  transition: background-color 150ms ease;
}

.deal-card:hover {
  background-color: var(--color-base-300);
}

.deal-card:active {
  cursor: grabbing;
}
</style>
