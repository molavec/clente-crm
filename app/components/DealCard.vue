<script setup lang="ts">
defineProps<{ deal: BoardDeal }>()
</script>

<template>
  <div class="deal-card card bg-base-200 border border-base-300" role="button" tabindex="0">
    <div class="card-body p-3.5 gap-1">
      <h3 class="font-medium text-sm leading-snug">{{ deal.title }}</h3>
      <p v-if="deal.contact" class="text-xs opacity-70">
        {{ deal.contact.name }}
        <span v-if="deal.company">· {{ deal.company.name }}</span>
      </p>
      <div class="mt-2">
        <span class="badge badge-ghost badge-xs font-mono">{{ formatMoney(deal.value) }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.deal-card {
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
