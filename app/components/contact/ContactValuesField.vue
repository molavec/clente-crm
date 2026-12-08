<script setup lang="ts" generic="T extends ContactValue | string">
/**
 * Lista editable en el lugar de correos o teléfonos (de un contacto o empresa).
 * Con tipo (`typed`, contactos) se muestra "valor (Tipo)" y se edita con el
 * valor arriba y el tipo abajo; sin tipo (empresas) los valores son strings.
 * Enter o salir del editor guarda, Escape cancela.
 * Cada cambio guarda la lista completa con `save` (el primero es el principal);
 * si falla, el llamador muestra el error y el editor sigue abierto.
 */

// #############
// Constantes
// #############
type Item = { value: string, label?: string }

// #############
// Props & emits
// #############
const props = withDefaults(defineProps<{
  kind: ContactValueKind
  /** ContactValue[] si `typed`; string[] si no. */
  values: T[]
  save: (values: T[]) => Promise<void>
  typed?: boolean
  /** Botón "+ Agregar" propio; con false, el padre usa add() (p. ej. junto a la etiqueta). */
  showAdd?: boolean
}>(), { typed: true, showAdd: true })

defineExpose({ add: () => startEdit('new') })

// #############
// Estado reactivo
// #############
const busy = ref(false)
// Edición: índice de la fila o 'new' para agregar
const editing = ref<number | 'new' | null>(null)
const draft = reactive<Item>({ value: '' })
// Solo hay un editor abierto a la vez: guarda su input al montarse
let valueInput: HTMLInputElement | null = null

// #############
// Computed
// #############
const items = computed<Item[]>(() => props.values.map((v): Item => (typeof v === 'string' ? { value: v } : v as ContactValue)))

const labels = computed(() => CONTACT_LABELS[props.kind])
const text = computed(() => props.kind === 'email'
  ? { add: 'Agregar correo', empty: 'Sin correos', type: 'email' as const, placeholder: 'nombre@empresa.com' }
  : { add: 'Agregar teléfono', empty: 'Sin teléfonos', type: 'tel' as const, placeholder: '+56 9 1234 5678' })

// #############
// Funciones
// #############
const setValueInput = (el: unknown) => {
  valueInput = el as HTMLInputElement | null
}

const commit = async (next: Item[]) => {
  busy.value = true
  try {
    await props.save((props.typed ? next : next.map((v) => v.value)) as T[])
  } finally {
    busy.value = false
  }
}

const without = (i: number) => items.value.filter((_, j) => j !== i)

const href = (value: string) => (props.kind === 'email' ? `mailto:${value}` : `tel:${phoneDigits(value)}`)

const startEdit = async (target: number | 'new') => {
  const current = target === 'new' ? null : items.value[target]
  Object.assign(draft, current ?? { value: '', label: props.typed ? DEFAULT_LABEL[props.kind] : undefined })
  editing.value = target
  await nextTick()
  valueInput?.focus()
  if (current) valueInput?.select()
}

const cancel = () => {
  editing.value = null
}

const commitEdit = async () => {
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

/** Acciones del editor: guardan y cierran; si fallan, el editor sigue abierto. */
const editorAction = async (next: Item[]) => {
  if (busy.value) return
  try {
    await commit(next)
    editing.value = null
  } catch {
    valueInput?.focus()
  }
}

// #############
// Event handlers
// #############
/** Pasa a ser el principal (primero), con lo que se esté editando. */
const makePrimary = (i: number) => {
  const value = draft.value.trim()
  const item: Item = value ? (props.typed ? { value, label: draft.label } : { value }) : items.value[i]!
  editorAction([item, ...without(i)])
}

const remove = (i: number) => {
  editorAction(without(i))
}

// Salir del editor (valor o tipo) guarda; moverse entre ambos no
const handleEditorFocusOut = (e: FocusEvent) => {
  const editor = e.currentTarget as HTMLElement
  if (editor.contains(e.relatedTarget as Node | null)) return
  commitEdit()
}
</script>

<template>
  <div class="values">
    <ul v-if="items.length || editing === 'new'" class="flex flex-col gap-1 w-full">
      <li v-for="(item, i) in items" :key="`${i}-${item.value}`">
        <!-- Edición: valor con acciones a la derecha; tipo abajo -->
        <div v-if="editing === i" class="editor" @focusout="handleEditorFocusOut" @keydown.esc.prevent="cancel">
          <!-- Los botones no quitan el foco al input (mousedown.prevent) -->
          <div class="editor-row">
            <input
              :ref="setValueInput"
              v-model="draft.value"
              :type="text.type"
              :placeholder="text.placeholder"
              :disabled="busy"
              class="input input-sm flex-1 min-w-0"
              @keydown.enter.prevent="commitEdit"
            >
            <template v-if="items.length > 1">
              <span v-if="i === 0" class="star-on text-warning" title="Es el principal">
                <IconStar class="icon" filled />
                <span class="sr-only">Principal</span>
              </span>
              <button
                v-else
                type="button"
                class="btn btn-xs btn-ghost btn-square"
                title="Marcar como principal"
                aria-label="Marcar como principal"
                :disabled="busy"
                @mousedown.prevent
                @click="makePrimary(i)"
              >
                <IconStar class="icon" />
              </button>
            </template>
            <button
              type="button"
              class="btn btn-xs btn-ghost btn-square text-error"
              title="Eliminar"
              :aria-label="`Eliminar ${item.value}`"
              :disabled="busy"
              @mousedown.prevent
              @click="remove(i)"
            >
              <IconTrash class="icon" />
            </button>
          </div>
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
          <span v-if="i === 0 && items.length > 1" class="star-read text-warning" title="Principal">
            <IconStar class="icon" filled />
            <span class="sr-only">Principal</span>
          </span>
          <a :href="href(item.value)" class="btn btn-xs btn-ghost btn-square action" :title="kind === 'email' ? 'Enviar correo' : 'Llamar'">
            {{ kind === 'email' ? '✉' : '☎' }}
          </a>
        </div>
      </li>

      <li v-if="editing === 'new'">
        <div class="editor" @focusout="handleEditorFocusOut" @keydown.esc.prevent="cancel">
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

    <button v-if="showAdd && editing !== 'new'" type="button" class="btn btn-xs btn-ghost add" :disabled="busy" @click="startEdit('new')">+ {{ text.add }}</button>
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
  width: 100%;
  padding: 0.125rem 0;
}

.editor-row {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  width: 100%;
}

/* Estrella del principal en lectura (reemplaza al badge) */
.star-read {
  display: inline-flex;
  flex-shrink: 0;
}

.star-read .icon {
  font-size: 0.8125rem;
}

/* Estrella fija del principal: mismo tamaño que un btn-xs, sin hover */
.star-on {
  display: inline-grid;
  place-items: center;
  width: 1.5rem;
  height: 1.5rem;
}

.icon {
  font-size: 0.9375rem;
}

.action {
  flex-shrink: 0;
  opacity: 0.35;
  transition: opacity 150ms ease;
}

.item:hover .action,
.action:focus-visible {
  opacity: 1;
}

.add {
  margin-left: -0.5rem;
  opacity: 0.7;
}
</style>
