<script setup lang="ts">
/**
 * Campo editable en el lugar: muestra el valor y al hacer clic se vuelve input.
 * Enter o salir del campo guarda; Escape cancela. Si `save` falla, sigue en edición.
 */

// #############
// Props & emits
// #############
const props = withDefaults(defineProps<{
  value: string | null
  save: (value: string | null) => Promise<void>
  placeholder?: string
  type?: 'text' | 'url' | 'email' | 'tel' | 'number' | 'date'
  required?: boolean
  inputClass?: string
  /** Sugerencias al escribir (el campo sigue siendo texto libre). */
  suggestions?: string[]
  /** Límites para type number/date. */
  min?: string | number
  max?: string | number
}>(), {
  suggestions: undefined,
  min: undefined,
  max: undefined,
  placeholder: '—',
  type: 'text',
  required: false,
  inputClass: '',
})

// #############
// Estado reactivo
// #############
const editing = ref(false)
const saving = ref(false)
const draft = ref('')
const input = ref<HTMLInputElement>()
const listId = `suggestions-${useId()}`

// #############
// Event handlers
// #############
const start = async () => {
  draft.value = props.value ?? ''
  editing.value = true
  await nextTick()
  input.value?.focus()
  // select() no aplica a number/date
  if (props.type !== 'number' && props.type !== 'date') input.value?.select()
}

const cancel = () => {
  editing.value = false
}

const commit = async () => {
  if (!editing.value || saving.value) return
  // v-model en type=number entrega number: se normaliza a texto
  const next = String(draft.value ?? '').trim() || null
  if (next === (props.value ?? null)) return cancel()
  if (props.required && !next) return cancel()
  saving.value = true
  try {
    await props.save(next)
    editing.value = false
  } catch {
    // el llamador muestra el error; se mantiene la edición para corregir
    input.value?.focus()
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <template v-if="editing">
    <input
      ref="input"
      v-model="draft"
      :type="type"
      :min="min"
      :max="max"
      :list="suggestions ? listId : undefined"
      :placeholder="placeholder === '—' ? '' : placeholder"
      :disabled="saving"
      class="input input-sm field"
      :class="inputClass"
      @keydown.enter.prevent="commit"
      @keydown.esc.prevent="cancel"
      @blur="commit"
    >
    <datalist v-if="suggestions" :id="listId">
      <option v-for="suggestion in suggestions" :key="suggestion" :value="suggestion" />
    </datalist>
  </template>
  <button v-else type="button" class="display" title="Clic para editar" @click="start">
    <slot :value="value">
      <span v-if="value">{{ value }}</span>
      <span v-else class="opacity-50">{{ placeholder }}</span>
    </slot>
  </button>
</template>

<style scoped>
.field {
  width: 100%;
  font: inherit;
}

.display {
  display: inline-block;
  max-width: 100%;
  margin: -0.125rem -0.375rem;
  padding: 0.125rem 0.375rem;
  border-radius: 0.375rem;
  text-align: left;
  word-break: break-word;
  cursor: text;
  transition: background 150ms ease;
}

.display:hover {
  background: color-mix(in oklab, var(--color-base-content) 8%, transparent);
}
</style>
