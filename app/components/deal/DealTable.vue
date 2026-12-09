<script setup lang="ts">
// #############
// Imports
// #############
import type { TableColumn } from '~/utils/table'

// #############
// Composables
// #############
const { data: users } = useUsers()

// #############
// Props & emits
// #############
const props = defineProps<{
  stages: BoardStage[]
  /** Filtro del listado: solo se muestran los deals que lo cumplen (sin él, todos). */
  matches?: (deal: BoardDeal) => boolean
}>()
const emit = defineEmits<{ open: [dealId: string] }>()

// #############
// Computed
// #############
const ownerNames = computed(() => new Map(users.value.map((u) => [u.id, u.name])))

/** Un deal por fila, con la posición de su etapa en el pipeline (para ordenar) y el estilo del badge. */
const rows = computed(() =>
  props.stages.flatMap((stage, stageIndex) => {
    const stageBadge = stageBadgeStyle(stage.color, stage.outcome)
    const deals = props.matches ? stage.deals.filter(props.matches) : stage.deals
    return deals.map((deal) => ({ ...deal, stageIndex, stageBadge }))
  }),
)

type DealRow = (typeof rows.value)[number]

const columns = computed<TableColumn<DealRow>[]>(() => [
  { key: 'title', label: 'Oportunidad', value: (d) => d.title },
  { key: 'contact', label: 'Contacto', value: (d) => d.contact?.name },
  { key: 'company', label: 'Empresa', value: (d) => d.company?.name },
  { key: 'stage', label: 'Etapa', value: (d) => d.stage.name, sortValue: (d) => d.stageIndex },
  { key: 'value', label: 'Valor', value: (d) => formatMoney(d.value), sortValue: (d) => d.value, align: 'right', mono: true },
  { key: 'probability', label: 'Probabilidad', value: (d) => `${d.probability}%`, sortValue: (d) => d.probability, align: 'right', hidden: true },
  { key: 'close', label: 'Cierre', value: (d) => formatShortDate(d.expectedCloseDate), sortValue: (d) => d.expectedCloseDate },
  { key: 'owner', label: 'Responsable', value: (d) => (d.ownerId ? ownerNames.value.get(d.ownerId) : null), hidden: true },
  { key: 'source', label: 'Origen', value: (d) => optionLabel(DEAL_SOURCES, d.source), hidden: true },
  { key: 'tags', label: 'Etiquetas', value: (d) => d.tags.join(', ') || null, hidden: true },
  { key: 'created', label: 'Creado', value: (d) => formatShortDate(d.createdAt), sortValue: (d) => d.createdAt, hidden: true },
  { key: 'updated', label: 'Actualizado', value: (d) => formatShortDate(d.updatedAt), sortValue: (d) => d.updatedAt, hidden: true },
])
</script>

<template>
  <AppDataTable
    :rows="rows"
    :columns="columns"
    prefs-key="deals"
    empty-text="No hay oportunidades que mostrar."
    clickable
    @row-click="(deal) => emit('open', deal.id)"
  >
    <template #cell-title="{ row }">
      <span class="font-medium">{{ row.title }}</span>
    </template>
    <template #cell-stage="{ row }">
      <span class="badge badge-sm" :style="row.stageBadge">{{ row.stage.name }}</span>
    </template>
    <template #cell-tags="{ row }">
      <span v-if="!row.tags.length">—</span>
      <span v-for="tag in row.tags" :key="tag" class="badge badge-xs badge-ghost mr-1">{{ tag }}</span>
    </template>
  </AppDataTable>
</template>
