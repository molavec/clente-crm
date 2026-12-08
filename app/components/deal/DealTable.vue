<script setup lang="ts">
// #############
// Props & emits
// #############
const props = defineProps<{ stages: BoardStage[] }>()
const emit = defineEmits<{ open: [dealId: string] }>()

// #############
// Computed
// #############
const rows = computed(() =>
  props.stages.flatMap((stage) =>
    stage.deals.map((deal) => ({ ...deal, stageName: stage.name, stageBadge: stageBadgeClass(stage.outcome) })),
  ),
)
</script>

<template>
  <div class="overflow-x-auto rounded-box bg-base-100 shadow-sm">
    <table class="table table-zebra">
      <thead>
        <tr>
          <th>Oportunidad</th>
          <th>Contacto / Empresa</th>
          <th>Etapa</th>
          <th class="text-right">Valor</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="deal in rows" :key="deal.id" class="hover row" @click="emit('open', deal.id)">
          <td class="font-medium">{{ deal.title }}</td>
          <td>
            <div>{{ deal.contact?.name ?? 'Sin contacto' }}</div>
            <div class="text-xs opacity-60">{{ deal.company?.name }}</div>
          </td>
          <td>
            <span class="badge badge-sm" :class="deal.stageBadge">{{ deal.stageName }}</span>
          </td>
          <td class="text-right font-mono">{{ formatMoney(deal.value) }}</td>
        </tr>
        <tr v-if="rows.length === 0">
          <td colspan="4" class="empty">No hay oportunidades todavía.</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.row {
  cursor: pointer;
}

.empty {
  text-align: center;
  opacity: 0.6;
  padding-block: 2rem;
}
</style>
