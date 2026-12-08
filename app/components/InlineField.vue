<script setup lang="ts">
/**
 * Campo editable en el lugar: muestra el valor y al hacer clic se vuelve input.
 * Enter o salir del campo guarda; Escape cancela. Si `save` falla, sigue en edición.
 */
const props = withDefaults(defineProps<{
  value: string | null
  save: (value: string | null) => Promise<void>
  placeholder?: string
  type?: 'text' | 'url' | 'email' | 'tel'
  required?: boolean
  inputClass?: string
}>(), {
  placeholder: '—',
  type: 'text',
  required: false,
  inputClass: '',
})

const editing = ref(false)
const saving = ref(false)
const draft = ref('')
const input = ref<HTMLInputElement>()

async function start() {
  draft.value = props.value ?? ''
  editing.value = true
  await nextTick()
  input.value?.select()
}

function cancel() {
  editing.value = false
}

async function commit() {
  if (!editing.value || saving.value) return
  const next = draft.value.trim() || null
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
  <input
    v-if="editing"
    ref="input"
    v-model="draft"
    :type="type"
    :placeholder="placeholder === '—' ? '' : placeholder"
    :disabled="saving"
    class="input input-sm field"
    :class="inputClass"
    @keydown.enter.prevent="commit"
    @keydown.esc.prevent="cancel"
    @blur="commit"
  >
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
