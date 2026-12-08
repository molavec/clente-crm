<script setup lang="ts" generic="T extends ContactValue | string">
/**
 * Lista editable en el lugar de correos o teléfonos (de un contacto o empresa).
 * Con tipo (`typed`, contactos) se muestra "valor (Tipo)" y se edita con el
 * valor arriba y el tipo abajo; sin tipo (empresas) los valores son strings.
 * Enter o salir del editor guarda, Escape cancela.
 * Cada cambio guarda la lista completa con `save` (el primero es el principal);
 * si falla, el llamador muestra el error y el editor sigue abierto.
 */
type Item = { value: string, label?: string }

const props = withDefaults(defineProps<{
  kind: ContactValueKind
  /** ContactValue[] si `typed`; string[] si no. */
  values: T[]
  save: (values: T[]) => Promise<void>
  typed?: boolean
}>(), { typed: true })

const items = computed<Item[]>(() => props.values.map((v): Item => (typeof v === 'string' ? { value: v } : v as ContactValue)))

const labels = computed(() => CONTACT_LABELS[props.kind])
const text = computed(() => props.kind === 'email'
  ? { add: 'Agregar correo', empty: 'Sin correos', type: 'email' as const, placeholder: 'nombre@empresa.com' }
  : { add: 'Agregar teléfono', empty: 'Sin teléfonos', type: 'tel' as const, placeholder: '+56 9 1234 5678' })

const busy = ref(false)

async function commit(next: Item[]) {
  busy.value = true
  try {
    await props.save((props.typed ? next : next.map((v) => v.value)) as T[])
  } finally {
    busy.value = false
  }
}

const without = (i: number) => items.value.filter((_, j) => j !== i)

function makePrimary(i: number) {
  commit([items.value[i]!, ...without(i)]).catch(() => {})
}

function remove(i: number) {
  commit(without(i)).catch(() => {})
}

const href = (value: string) => (props.kind === 'email' ? `mailto:${value}` : `tel:${phoneDigits(value)}`)

// ─── Edición: índice de la fila o 'new' para agregar ───────────────────────
const editing = ref<number | 'new' | null>(null)
const draft = reactive<Item>({ value: '' })
// Solo hay un editor abierto a la vez: guarda su input al montarse
let valueInput: HTMLInputElement | null = null
const setValueInput = (el: unknown) => {
  valueInput = el as HTMLInputElement | null
}

async function startEdit(target: number | 'new') {
  const current = target === 'new' ? null : items.value[target]
  Object.assign(draft, current ?? { value: '', label: props.typed ? DEFAULT_LABEL[props.kind] : undefined })
  editing.value = target
  await nextTick()
  valueInput?.focus()
  if (current) valueInput?.select()
}

function cancel() {
  editing.value = null
}

async function commitEdit() {
  const target = editing.value
  if (target === null || busy.value) return
  const value = draft.value.trim()
  const item: Item = props.typed ? { value, label: draft.label } : { value }

  let next: Item[] | null
  if (target === 'new') {
    next = value ? [...items.value, item] : null
  } else {
    const current = items.value[target]!
    const unchanged = value === current.value && draft.label === current.label
    // Vaciar el valor quita el elemento
    next = unchanged ? null : value ? items.value.map((v, j) => (j === target ? item : v)) : without(target)
  }
  if (!next) return cancel()

  try {
    await commit(next)
    editing.value = null
  } catch {
    valueInput?.focus()
  }
}

// Salir del editor (valor o tipo) guarda; moverse entre ambos no
function onEditorFocusOut(e: FocusEvent) {
  const editor = e.currentTarget as HTMLElement
  if (editor.contains(e.relatedTarget as Node | null)) return
  commitEdit()
}
</script>

<template>
  <div class="values">
    <ul v-if="items.length || editing === 'new'" class="flex flex-col gap-1 w-full">
      <li v-for="(item, i) in items" :key="`${i}-${item.value}`">
        <!-- Edición: valor arriba, tipo abajo -->
        <div v-if="editing === i" class="editor" @focusout="onEditorFocusOut" @keydown.esc.prevent="cancel">
          <input
            :ref="setValueInput"
            v-model="draft.value"
            :type="text.type"
            :placeholder="text.placeholder"
            :disabled="busy"
            class="input input-sm w-full"
            @keydown.enter.prevent="commitEdit"
          >
          <select v-if="typed" v-model="draft.label" class="select select-xs w-36" :disabled="busy" aria-label="Tipo" @keydown.enter.prevent="commitEdit">
            <option v-for="(name, key) in labels" :key="key" :value="key">{{ name }}</option>
          </select>
        </div>

        <!-- Lectura: "valor (Tipo)" -->
        <div v-else class="item">
          <button type="button" class="display" title="Clic para editar" :disabled="busy" @click="startEdit(i)">
            <span class="value">{{ item.value }}</span>
            <span v-if="typed && item.label" class="type">({{ contactLabel(kind, item.label) }})</span>
          </button>
          <span v-if="i === 0 && items.length > 1" class="badge badge-xs badge-soft badge-primary shrink-0">Principal</span>
          <div class="actions">
            <a :href="href(item.value)" class="btn btn-xs btn-ghost btn-square" :title="kind === 'email' ? 'Enviar correo' : 'Llamar'">
              {{ kind === 'email' ? '✉' : '☎' }}
            </a>
            <button v-if="i > 0" type="button" class="btn btn-xs btn-ghost btn-square" title="Marcar como principal" :disabled="busy" @click="makePrimary(i)">★</button>
            <button type="button" class="btn btn-xs btn-ghost btn-square" title="Quitar" :aria-label="`Quitar ${item.value}`" :disabled="busy" @click="remove(i)">✕</button>
          </div>
        </div>
      </li>

      <li v-if="editing === 'new'">
        <div class="editor" @focusout="onEditorFocusOut" @keydown.esc.prevent="cancel">
          <input
            :ref="setValueInput"
            v-model="draft.value"
            :type="text.type"
            :placeholder="text.placeholder"
            :disabled="busy"
            class="input input-sm w-full"
            @keydown.enter.prevent="commitEdit"
          >
          <select v-if="typed" v-model="draft.label" class="select select-xs w-36" :disabled="busy" aria-label="Tipo" @keydown.enter.prevent="commitEdit">
            <option v-for="(name, key) in labels" :key="key" :value="key">{{ name }}</option>
          </select>
        </div>
      </li>
    </ul>
    <p v-else class="opacity-50">{{ text.empty }}</p>

    <button v-if="editing !== 'new'" type="button" class="btn btn-xs btn-ghost add" :disabled="busy" @click="startEdit('new')">+ {{ text.add }}</button>
  </div>
</template>

<style scoped>
.values {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25rem;
  min-width: 0;
}

.item {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  min-width: 0;
}

.display {
  min-width: 0;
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

.type {
  margin-left: 0.375rem;
  opacity: 0.5;
  font-size: 0.8125rem;
}

.editor {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25rem;
  padding: 0.125rem 0;
}

.actions {
  display: flex;
  flex-shrink: 0;
  opacity: 0.35;
  transition: opacity 150ms ease;
}

.item:hover .actions,
.actions:focus-within {
  opacity: 1;
}

.add {
  margin-left: -0.5rem;
  opacity: 0.7;
}
</style>
