<script setup lang="ts">
/**
 * Etiquetas editables en el lugar. Cada etiqueta muestra su ✕ solo al pasar el
 * cursor; para agregar, el padre llama a add() (p. ej. desde un "+" junto a la
 * etiqueta del campo). Enter o salir del input guarda, Escape cancela.
 * Cada cambio guarda la lista completa con `save`; si falla, el llamador
 * muestra el error y el input sigue abierto.
 */

// #############
// Props & emits
// #############
const props = defineProps<{
  values: string[]
  save: (values: string[]) => Promise<void>
}>()

defineExpose({ add: () => add() })

// #############
// Estado reactivo
// #############
const busy = ref(false)
const adding = ref(false)
const draft = ref('')
const input = ref<HTMLInputElement>()

// #############
// Funciones
// #############
const commit = async (next: string[]) => {
  busy.value = true
  try {
    await props.save(next)
  } finally {
    busy.value = false
  }
}

// #############
// Event handlers
// #############
const remove = (i: number) => {
  commit(props.values.filter((_, j) => j !== i)).catch(() => {})
}

const add = async () => {
  draft.value = ''
  adding.value = true
  await nextTick()
  input.value?.focus()
}

const commitAdd = async () => {
  if (!adding.value || busy.value) return
  const tag = draft.value.trim()
  const exists = props.values.some((t) => t.toLowerCase() === tag.toLowerCase())
  if (!tag || exists) {
    adding.value = false
    return
  }
  try {
    await commit([...props.values, tag])
    adding.value = false
  } catch {
    input.value?.focus()
  }
}

</script>

<template>
  <div class="tags">
    <span v-for="(tag, i) in values" :key="tag" class="badge badge-sm badge-ghost tag">
      {{ tag }}
      <button type="button" class="remove" :aria-label="`Quitar etiqueta ${tag}`" title="Quitar" :disabled="busy" @click="remove(i)">✕</button>
    </span>
    <input
      v-if="adding"
      ref="input"
      v-model="draft"
      class="input input-xs w-32"
      maxlength="40"
      placeholder="Nueva etiqueta"
      :disabled="busy"
      @keydown.enter.prevent="commitAdd"
      @keydown.esc.prevent="adding = false"
      @blur="commitAdd"
    >
    <span v-else-if="values.length === 0" class="opacity-50">Sin etiquetas</span>
  </div>
</template>

<style scoped>
.tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem;
}

.tag {
  gap: 0.25rem;
}

.remove {
  display: none;
  margin-right: -0.25rem;
  font-size: 0.625rem;
  line-height: 1;
  opacity: 0.6;
  cursor: pointer;
}

.remove:hover {
  opacity: 1;
}

.tag:hover .remove,
.remove:focus-visible {
  display: inline;
}
</style>
