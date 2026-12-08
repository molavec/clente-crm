<script setup lang="ts">
/**
 * Correos o teléfonos dentro de un formulario (v-model): filas de etiqueta +
 * valor, con botón para agregar más. Las filas vacías las descarta el servidor.
 */

// #############
// Props & emits
// #############
const props = defineProps<{ kind: ContactValueKind }>()
const model = defineModel<ContactValue[]>({ required: true })

// #############
// Estado reactivo
// #############
const inputs = ref<HTMLInputElement[]>([])

// #############
// Computed
// #############
const labels = computed(() => CONTACT_LABELS[props.kind])
const text = computed(() => props.kind === 'email'
  ? { add: 'Agregar otro correo', type: 'email' as const, placeholder: 'nombre@empresa.com', max: 320 }
  : { add: 'Agregar otro teléfono', type: 'tel' as const, placeholder: '+56 9 1234 5678', max: 50 })

// #############
// Event handlers
// #############
const add = async () => {
  model.value.push({ value: '', label: DEFAULT_LABEL[props.kind] })
  await nextTick()
  inputs.value.at(-1)?.focus()
}

const remove = (i: number) => {
  model.value.splice(i, 1)
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <div v-for="(item, i) in model" :key="i" class="join w-full">
      <select v-model="item.label" class="select join-item w-28 shrink-0" aria-label="Etiqueta">
        <option v-for="(name, key) in labels" :key="key" :value="key">{{ name }}</option>
      </select>
      <input
        ref="inputs"
        v-model="item.value"
        :type="text.type"
        :placeholder="text.placeholder"
        :maxlength="text.max"
        class="input join-item w-full min-w-0"
      >
      <button v-if="model.length > 1" type="button" class="btn join-item btn-square" aria-label="Quitar" @click="remove(i)">✕</button>
    </div>
    <button type="button" class="btn btn-xs btn-ghost self-start" @click="add">+ {{ text.add }}</button>
  </div>
</template>
