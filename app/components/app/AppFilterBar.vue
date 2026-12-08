<script setup lang="ts">
/**
 * Filtros de un listado como chips ("Valor ≥ 10.000.000 ×") más "+ Filtro".
 * Clic en un chip lo edita; × lo quita. El editor pide campo → operador → valor
 * según el tipo del campo (shared/utils/filters.ts).
 */

// #############
// Props & emits
// #############
const props = defineProps<{
  // FilterField<never>: sirve para los campos de cualquier listado (solo se leen sus datos)
  fields: Record<string, FilterField<never>>
  /** Opciones de los campos dinámicos (etapas, usuarios). */
  options?: Partial<Record<'stages' | 'users', FilterOption[]>>
  /** El editor se abre como una fila más debajo de los chips, en vez de un popup. */
  inline?: boolean
}>()

const rules = defineModel<FilterRule[]>({ required: true })

// #############
// Estado reactivo
// #############
const rootRef = ref<HTMLElement>()
/** Regla en edición: índice de un chip, 'new' para una nueva, o null. */
const editing = ref<number | 'new' | null>(null)
const draft = ref<FilterRule>({ field: '', op: 'contains', value: '' })

// #############
// Computed
// #############
const fieldEntries = computed(() => Object.entries(props.fields).map(([key, field]) => ({ key, ...field })))

const draftField = computed(() => props.fields[draft.value.field])
const draftOps = computed(() => (draftField.value ? OPS_BY_TYPE[draftField.value.type] : []))
const draftKind = computed(() => (draftField.value ? opValueKind(draft.value.op, draftField.value.type) : 'none'))
const draftOptions = computed(() => (draftField.value ? optionsOf(draftField.value) : []))
const draftReady = computed(() => !!draftField.value && isRuleComplete(draft.value, draftField.value.type))

// #############
// Ciclo de vida
// #############
const handleOutsideClick = (e: MouseEvent) => {
  if (editing.value !== null && !rootRef.value?.contains(e.target as Node)) editing.value = null
}

onMounted(() => document.addEventListener('click', handleOutsideClick))
onBeforeUnmount(() => document.removeEventListener('click', handleOutsideClick))

// #############
// Funciones
// #############
// Los computed de arriba la usan solo al evaluarse (después de esta línea)
const optionsOf = (field: FilterField<never>) =>
  field.options ?? (field.dynamicOptions ? props.options?.[field.dynamicOptions] ?? [] : [])

/** Texto del chip: "Valor ≥ 10.000.000", "Cierre estimado en los últimos 7 días". */
const describe = (rule: FilterRule) => {
  const field = props.fields[rule.field]
  if (!field) return rule.field
  const kind = opValueKind(rule.op, field.type)
  const op = OP_LABELS[rule.op]
  if (kind === 'none') return `${field.label} ${op}`
  if (kind === 'days') return `${field.label} ${op} ${rule.value} ${Number(rule.value) === 1 ? 'día' : 'días'}`
  if (kind === 'date') return `${field.label} ${op} ${formatShortDate(String(rule.value))}`
  if (kind === 'option') {
    const option = optionsOf(field).find((o) => o.value === rule.value)
    return `${field.label} ${op} ${option?.label ?? rule.value}`
  }
  if (kind === 'number') return `${field.label} ${op} ${Number(rule.value).toLocaleString('es-CL')}`
  return `${field.label} ${op} "${rule.value}"`
}

const openEditor = (target: number | 'new') => {
  if (target === 'new') {
    const [key, field] = Object.entries(props.fields)[0]!
    draft.value = { field: key, op: OPS_BY_TYPE[field.type][0]!, value: '' }
  } else {
    draft.value = { ...rules.value[target]! }
  }
  editing.value = target
}

// #############
// Event handlers
// #############
// Al cambiar de campo, el operador vuelve al primero de su tipo y el valor se limpia
const handleFieldChange = () => {
  const field = draftField.value
  if (!field) return
  draft.value = { field: draft.value.field, op: OPS_BY_TYPE[field.type][0]!, value: '' }
}

const handleOpChange = () => {
  if (draftKind.value === 'none') draft.value.value = null
}

const handleApply = () => {
  if (!draftReady.value) return
  const kind = draftKind.value
  const rule: FilterRule = {
    ...draft.value,
    value: kind === 'none' ? null : kind === 'number' || kind === 'days' ? Number(draft.value.value) : draft.value.value,
  }
  if (rule.value === null) delete rule.value
  rules.value = editing.value === 'new'
    ? [...rules.value, rule]
    : rules.value.map((r, i) => (i === editing.value ? rule : r))
  editing.value = null
}

const handleRemove = (index: number) => {
  rules.value = rules.value.filter((_, i) => i !== index)
  editing.value = null
}
</script>

<template>
  <div ref="rootRef" class="filter-bar" :class="{ 'is-inline': inline }">
    <div v-for="(rule, i) in rules" :key="i" class="chip" :class="{ 'is-editing': editing === i }">
      <button type="button" class="chip-text" @click="openEditor(i)">{{ describe(rule) }}</button>
      <button type="button" class="chip-remove" :aria-label="`Quitar filtro ${describe(rule)}`" @click="handleRemove(i)">×</button>
    </div>

    <button type="button" class="btn btn-sm btn-ghost add-btn" :class="{ 'btn-active': editing === 'new' }" @click="openEditor('new')">
      <IconPlus class="add-icon" /> Filtro
    </button>

    <!-- Editor: campo → operador → valor -->
    <!-- div y no form: la barra puede ir dentro de otro formulario (diálogo de vistas) -->
    <div v-if="editing !== null" class="editor bg-base-100" role="group" aria-label="Editar filtro" @keydown.enter.prevent="handleApply" @keydown.esc="editing = null">
      <select v-model="draft.field" class="select select-sm" aria-label="Campo" @change="handleFieldChange">
        <option v-for="f in fieldEntries" :key="f.key" :value="f.key">{{ f.label }}</option>
      </select>
      <select v-model="draft.op" class="select select-sm" aria-label="Condición" @change="handleOpChange">
        <option v-for="op in draftOps" :key="op" :value="op">{{ OP_LABELS[op] }}</option>
      </select>

      <input v-if="draftKind === 'text'" v-model="draft.value" class="input input-sm" placeholder="Texto" aria-label="Valor">
      <input v-else-if="draftKind === 'number'" v-model="draft.value" type="number" class="input input-sm" placeholder="0" aria-label="Valor">
      <input v-else-if="draftKind === 'date'" v-model="draft.value" type="date" class="input input-sm" aria-label="Fecha">
      <label v-else-if="draftKind === 'days'" class="input input-sm">
        <input v-model="draft.value" type="number" min="0" placeholder="7" aria-label="Días">
        <span class="opacity-60">días</span>
      </label>
      <select v-else-if="draftKind === 'option'" v-model="draft.value" class="select select-sm" aria-label="Valor">
        <option value="" disabled>Elige…</option>
        <option v-for="o in draftOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
      </select>

      <div class="editor-actions">
        <button v-if="editing !== 'new'" type="button" class="btn btn-sm btn-ghost text-error" @click="handleRemove(editing)">Quitar</button>
        <button type="button" class="btn btn-sm btn-ghost" @click="editing = null">Cancelar</button>
        <button type="button" class="btn btn-sm btn-primary" :disabled="!draftReady" @click="handleApply">Aplicar</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.filter-bar {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem;
}

.chip {
  display: inline-flex;
  align-items: center;
  height: 2rem;
  border: 1px solid color-mix(in oklab, var(--color-primary) 40%, var(--color-base-300));
  border-radius: var(--radius-field);
  background: color-mix(in oklab, var(--color-primary) 10%, var(--color-base-100));
  font-size: 0.8125rem;
}

.chip.is-editing {
  border-color: var(--color-primary);
}

.chip-text {
  padding: 0 0.25rem 0 0.625rem;
  cursor: pointer;
  white-space: nowrap;
}

.chip-remove {
  width: 1.75rem;
  height: 100%;
  border-radius: 0 var(--radius-field) var(--radius-field) 0;
  font-size: 1rem;
  line-height: 1;
  opacity: 0.55;
  cursor: pointer;
}

.chip-remove:hover {
  opacity: 1;
  background: color-mix(in oklab, var(--color-base-content) 8%, transparent);
}

.add-btn {
  gap: 0.25rem;
}

.add-icon {
  font-size: 0.875rem;
}

.editor {
  position: absolute;
  top: calc(100% + 0.375rem);
  left: 0;
  z-index: 30;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  width: max-content;
  max-width: min(36rem, calc(100vw - 2rem));
  padding: 0.75rem;
  border: 1px solid var(--color-base-300);
  border-radius: var(--radius-box);
  box-shadow: 0 12px 32px -12px rgb(0 0 0 / 0.25);
}

.editor .input,
.editor .select {
  width: auto;
  min-width: 9rem;
}

.editor-actions {
  display: flex;
  flex-basis: 100%;
  justify-content: flex-end;
  gap: 0.375rem;
}

/* Editor en línea: ocupa una fila propia dentro del contenedor, sin flotar */
.is-inline .editor {
  position: static;
  flex-basis: 100%;
  width: auto;
  max-width: none;
  margin-top: 0.25rem;
  padding: 0.75rem 0 0;
  border: 0;
  border-top: 1px dashed color-mix(in oklab, var(--color-base-content) 15%, transparent);
  border-radius: 0;
  box-shadow: none;
  background: transparent;
}

.is-inline .editor-actions {
  flex-basis: auto;
  margin-left: auto;
}
</style>
