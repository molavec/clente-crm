<script setup lang="ts" generic="T extends { id: string }">
/**
 * Estructura de los drawers para vincular (contactos, deals): arriba el formulario
 * para crear uno nuevo, cuyos campos también filtran la lista; abajo los existentes
 * para elegir. Los campos van en el slot `form` y cada fila en el slot `item`.
 */

// #############
// Props & emits
// #############
defineProps<{
  open: boolean
  /** Título del drawer; `eyebrow` va encima (a qué se vincula). */
  title: string
  eyebrow: string
  items: T[]
  isLinked: (item: T) => boolean
  pending: boolean
  saving: boolean
  /** El formulario está completo (habilita "Guardar nuevo"). */
  canSave: boolean
  loadingText: string
  emptyText: string
}>()
const emit = defineEmits<{ close: [], save: [], pick: [item: T] }>()
</script>

<template>
  <AppDrawer :open="open" :label="title" @close="emit('close')">
    <div class="body">
      <header class="flex items-start justify-between gap-2">
        <div>
          <p class="text-xs uppercase tracking-wider opacity-60">{{ eyebrow }}</p>
          <h2 class="text-xl font-bold">{{ title }}</h2>
        </div>
        <button class="btn btn-sm btn-ghost btn-square" aria-label="Cerrar" @click="emit('close')">✕</button>
      </header>

      <form class="flex flex-col gap-3" @submit.prevent="emit('save')">
        <slot name="form" />
        <button type="submit" class="btn btn-primary self-end" :disabled="saving || !canSave">
          <span v-if="saving" class="loading loading-spinner loading-sm" />
          Guardar nuevo
        </button>
      </form>

      <div class="divider my-0 text-xs opacity-60">o elige uno existente</div>

      <p v-if="pending" class="text-sm opacity-60">{{ loadingText }}</p>
      <p v-else-if="items.length === 0" class="text-sm opacity-60">{{ emptyText }}</p>
      <ul v-else class="list bg-base-200 rounded-box">
        <li v-for="item in items" :key="item.id" class="list-row items-center">
          <div class="min-w-0">
            <slot name="item" :item="item" />
          </div>
          <span v-if="isLinked(item)" class="badge badge-sm badge-ghost">Ya vinculado</span>
          <button v-else class="btn btn-xs" :disabled="saving" @click="emit('pick', item)">Vincular</button>
        </li>
      </ul>
    </div>
  </AppDrawer>
</template>

<style scoped>
.body {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  padding: 1.5rem;
}

.list-row {
  grid-template-columns: minmax(0, 1fr) auto;
}
</style>
