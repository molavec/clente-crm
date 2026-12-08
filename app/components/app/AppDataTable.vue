<script setup lang="ts" generic="T extends { id: string }">
/**
 * Tabla de un listado: orden por columna (clic en el encabezado: ascendente →
 * descendente → sin orden) y menú "Columnas" para mostrar, ocultar y reordenar
 * (arrastrando). Las preferencias se guardan por `prefsKey` (useTablePrefs).
 *
 * Celdas: por defecto el texto de `column.value(row)`; para otro contenido,
 * el slot `cell-<key>` recibe `{ row }`. El slot `toolbar` va a la izquierda
 * del menú Columnas (búsqueda y filtros del listado).
 */

// #############
// Imports
// #############
import { VueDraggable } from 'vue-draggable-plus'
import type { TableColumn } from '~/utils/table'

// #############
// Props & emits
// #############
// Excepción al orden: las props van antes de los composables porque useTablePrefs las usa
const props = withDefaults(defineProps<{
  rows: T[]
  columns: TableColumn<T>[]
  /** Clave de las preferencias guardadas (una por listado). */
  prefsKey: string
  emptyText?: string
  /** Filas clicables: emite row-click (p. ej. abrir el panel del deal). */
  clickable?: boolean
}>(), { emptyText: 'No hay resultados.', clickable: false })

const emit = defineEmits<{ 'row-click': [row: T] }>()

defineSlots<{
  toolbar?: () => unknown
  [cell: `cell-${string}`]: (props: { row: T }) => unknown
}>()

// #############
// Composables
// #############
const { prefs, reset } = useTablePrefs(props.prefsKey, () => ({
  order: props.columns.map((c) => c.key),
  hidden: props.columns.filter((c) => c.hidden).map((c) => c.key),
}))

// #############
// Estado reactivo
// #############
const menuRef = ref<HTMLDetailsElement>()

// #############
// Computed
// #############
/** Columnas en el orden guardado; las que no estén guardadas (nuevas) van al final. */
const orderedColumns = computed(() => {
  const byKey = new Map(props.columns.map((c) => [c.key, c]))
  const saved = prefs.value.order.filter((k) => byKey.has(k))
  const missing = props.columns.map((c) => c.key).filter((k) => !saved.includes(k))
  return [...saved, ...missing].map((k) => byKey.get(k)!)
})

const visibleColumns = computed(() => orderedColumns.value.filter((c) => !prefs.value.hidden.includes(c.key)))

/** Copia arrastrable del orden para el menú Columnas (VueDraggable la reordena en el lugar). */
const menuColumns = computed({
  get: () => orderedColumns.value,
  set: (columns) => {
    prefs.value = { ...prefs.value, order: columns.map((c) => c.key) }
  },
})

const sortedRows = computed(() => {
  const sort = prefs.value.sort
  const column = sort && props.columns.find((c) => c.key === sort.key)
  if (!sort || !column) return props.rows
  const getter = column.sortValue ?? column.value
  return [...props.rows].sort((a, b) => compareCells(getter(a), getter(b), sort.dir))
})

// #############
// Ciclo de vida
// #############
// El menú Columnas (details) se cierra al hacer clic fuera
const handleOutsideClick = (e: MouseEvent) => {
  if (menuRef.value?.open && !menuRef.value.contains(e.target as Node)) menuRef.value.open = false
}

onMounted(() => document.addEventListener('click', handleOutsideClick))
onBeforeUnmount(() => document.removeEventListener('click', handleOutsideClick))

// #############
// Funciones
// #############
const sortDir = (key: string) => (prefs.value.sort?.key === key ? prefs.value.sort.dir : null)

const ariaSort = (key: string) => {
  const dir = sortDir(key)
  return dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : 'none'
}

// #############
// Event handlers
// #############
const handleSort = (key: string) => {
  const dir = sortDir(key)
  const sort = dir === null ? { key, dir: 'asc' as const } : dir === 'asc' ? { key, dir: 'desc' as const } : null
  prefs.value = { ...prefs.value, sort }
}

// Siempre queda al menos una columna visible
const handleToggleColumn = (key: string) => {
  const hidden = prefs.value.hidden.includes(key)
    ? prefs.value.hidden.filter((k) => k !== key)
    : [...prefs.value.hidden, key]
  if (hidden.length >= props.columns.length) return
  prefs.value = { ...prefs.value, hidden }
}
</script>

<template>
  <div class="data-table">
    <div class="toolbar">
      <div class="toolbar-start">
        <slot name="toolbar" />
      </div>

      <details ref="menuRef" class="dropdown dropdown-end">
        <summary class="btn btn-sm btn-ghost">Columnas</summary>
        <div class="dropdown-content columns-menu bg-base-100">
          <p class="menu-title-row">
            <span>Columnas</span>
            <button type="button" class="btn btn-ghost btn-xs" @click="reset">Restablecer</button>
          </p>
          <VueDraggable v-model="menuColumns" tag="ul" handle=".handle" :animation="150" ghost-class="ghost" class="columns-list">
            <li v-for="column in menuColumns" :key="column.key">
              <span class="handle" title="Arrastra para reordenar" aria-hidden="true">⠿</span>
              <label class="column-toggle">
                <input
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-primary"
                  :checked="!prefs.hidden.includes(column.key)"
                  @change="handleToggleColumn(column.key)"
                >
                {{ column.label }}
              </label>
            </li>
          </VueDraggable>
        </div>
      </details>
    </div>

    <div class="overflow-x-auto rounded-box bg-base-100 shadow-sm">
      <table class="table table-zebra">
        <thead>
          <tr>
            <th
              v-for="column in visibleColumns"
              :key="column.key"
              :class="{ 'text-right': column.align === 'right' }"
              :aria-sort="ariaSort(column.key)"
            >
              <button
                v-if="column.sortable !== false"
                type="button"
                class="sort-btn"
                :class="{ 'is-sorted': sortDir(column.key), 'justify-end': column.align === 'right' }"
                @click="handleSort(column.key)"
              >
                {{ column.label }}
                <span class="sort-arrow" aria-hidden="true">{{ sortDir(column.key) === 'desc' ? '↓' : '↑' }}</span>
              </button>
              <template v-else>{{ column.label }}</template>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in sortedRows"
            :key="row.id"
            class="hover"
            :class="{ 'is-clickable': clickable }"
            @click="clickable && emit('row-click', row)"
          >
            <td
              v-for="column in visibleColumns"
              :key="column.key"
              :class="{ 'text-right': column.align === 'right', 'font-mono': column.mono }"
            >
              <slot :name="`cell-${column.key}`" :row="row">{{ column.value(row) ?? '—' }}</slot>
            </td>
          </tr>
          <tr v-if="sortedRows.length === 0">
            <td :colspan="visibleColumns.length" class="empty">{{ emptyText }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.toolbar-start {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}

.columns-menu {
  z-index: 30;
  width: 15rem;
  margin-top: 0.25rem;
  padding: 0.5rem;
  border: 1px solid var(--color-base-300);
  border-radius: var(--radius-box);
  box-shadow: 0 12px 32px -12px rgb(0 0 0 / 0.25);
}

.menu-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.125rem 0.25rem 0.375rem;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: color-mix(in oklab, var(--color-base-content) 55%, transparent);
}

.menu-title-row .btn {
  letter-spacing: normal;
  text-transform: none;
}

.columns-list li {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.25rem;
  border-radius: var(--radius-field);
}

.columns-list li:hover {
  background: var(--color-base-200);
}

.handle {
  cursor: grab;
  opacity: 0.4;
  user-select: none;
}

.column-toggle {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  cursor: pointer;
}

.columns-list :deep(.ghost) {
  opacity: 0.4;
}

/* Encabezado ordenable: la flecha solo se ve al pasar el mouse o si ordena */
.sort-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  width: 100%;
  font: inherit;
  color: inherit;
  cursor: pointer;
}

.sort-arrow {
  opacity: 0;
  transition: opacity 150ms ease;
}

.sort-btn:hover .sort-arrow {
  opacity: 0.4;
}

.sort-btn.is-sorted {
  color: var(--color-base-content);
}

.sort-btn.is-sorted .sort-arrow {
  opacity: 1;
  color: var(--color-primary);
}

.is-clickable {
  cursor: pointer;
}

.empty {
  text-align: center;
  opacity: 0.6;
  padding-block: 2rem;
}
</style>
