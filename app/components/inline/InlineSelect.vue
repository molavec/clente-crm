<script setup lang="ts">
/**
 * Selección editable en el lugar (pareja de InlineField): muestra el valor y al
 * hacer clic se vuelve un select. Guarda al cambiar; Escape o salir cancela.
 */

// #############
// Props & emits
// #############
const props = withDefaults(defineProps<{
  value: string | null
  options: { value: string, label: string }[]
  save: (value: string | null) => Promise<void>
  placeholder?: string
  /** Texto de la opción vacía; si se omite, no se puede dejar sin valor. */
  emptyLabel?: string
}>(), {
  placeholder: '—',
  emptyLabel: undefined,
})

// #############
// Estado reactivo
// #############
const editing = ref(false)
const saving = ref(false)
const select = ref<HTMLSelectElement>()

// #############
// Computed
// #############
const label = computed(() => props.options.find((o) => o.value === props.value)?.label ?? null)

// #############
// Event handlers
// #############
const start = async () => {
  editing.value = true
  await nextTick()
  select.value?.focus()
}

const change = async (e: Event) => {
  const next = (e.target as HTMLSelectElement).value || null
  if (next === props.value) return (editing.value = false)
  saving.value = true
  try {
    await props.save(next)
    editing.value = false
  } catch {
    // el llamador muestra el error; se mantiene abierto para reintentar
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <select
    v-if="editing"
    ref="select"
    class="select select-sm w-full"
    :value="value ?? ''"
    :disabled="saving"
    @change="change"
    @keydown.esc.prevent="editing = false"
    @blur="!saving && (editing = false)"
  >
    <option v-if="emptyLabel !== undefined" value="">{{ emptyLabel }}</option>
    <option v-for="o in options" :key="o.value" :value="o.value">{{ o.label }}</option>
  </select>
  <button v-else type="button" class="display" title="Clic para cambiar" @click="start">
    <slot :label="label">
      <span v-if="label">{{ label }}</span>
      <span v-else class="opacity-50">{{ placeholder }}</span>
    </slot>
  </button>
</template>

<style scoped>
.display {
  display: inline-block;
  max-width: 100%;
  margin: -0.125rem -0.375rem;
  padding: 0.125rem 0.375rem;
  border-radius: 0.375rem;
  text-align: left;
  word-break: break-word;
  cursor: pointer;
  transition: background 150ms ease;
}

.display:hover {
  background: color-mix(in oklab, var(--color-base-content) 8%, transparent);
}
</style>
