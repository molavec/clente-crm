<script setup lang="ts" generic="F extends string">
/**
 * Selector de período: menú con los rangos típicos y "Personalizado", que abre al
 * lado una columna con un calendario para elegir el primer y el último día. El botón
 * muestra el rango elegido como texto. Opcionalmente, qué fecha se filtra (`fields`).
 */

// #############
// Composables
// #############
const settings = useAppSettings()

// #############
// Props & emits
// #############
const props = withDefaults(defineProps<{
  /** Fechas por las que se puede filtrar (p. ej. creación o cierre); sin ellas no hay selector. */
  fields?: readonly { key: F, label: string }[]
  /** Muestra los rangos hacia adelante ("Próximos 30 días"). */
  future?: boolean
}>(), { fields: undefined, future: false })

const range = defineModel<DateRangeValue>({ required: true })
const field = defineModel<F>('field')

// #############
// Estado reactivo
// #############
const menuRef = ref<HTMLDetailsElement>()
/** Columna del calendario abierta (se abre al elegir "Personalizado"). */
const customOpen = ref(false)
/** Primer día marcado en el calendario mientras falta el último. */
const tentativeFrom = ref<string | null>(null)

// #############
// Computed
// #############
const presets = computed(() => DATE_RANGE_PRESETS.filter((p) => props.future || !('future' in p)))

const bounds = computed(() => resolveDateRange(range.value, new Date(), settings.value.regional.weekStart))

/** Texto del botón: el nombre del rango, o las fechas si es personalizado. */
const label = computed(() => {
  if (range.value.preset === 'custom' && bounds.value) return formatDateRange(bounds.value.from, bounds.value.to)
  return DATE_RANGE_PRESETS.find((p) => p.key === range.value.preset)?.label ?? 'Período'
})

const fieldLabel = computed(() => props.fields?.find((f) => f.key === field.value)?.label)

/** Detalle al pasar el mouse: qué fecha se filtra y entre qué días. */
const title = computed(() => {
  const dates = bounds.value ? formatDateRange(bounds.value.from, bounds.value.to) : 'sin límite'
  return fieldLabel.value ? `${fieldLabel.value}: ${dates}` : dates
})

/** Valor del calendario ('desde/hasta'), para que muestre el rango ya elegido. */
const calendarValue = computed(() => (range.value.preset === 'custom' && bounds.value ? `${bounds.value.from}/${bounds.value.to}` : ''))

const customText = computed(() => {
  if (tentativeFrom.value) return `${formatShortDate(tentativeFrom.value)} – elige el último día`
  return calendarValue.value ? label.value : 'Elige el primer y el último día'
})

// #############
// Ciclo de vida
// #############
// El menú (details) se cierra al hacer clic fuera
const handleOutsideClick = (e: MouseEvent) => {
  if (menuRef.value?.open && !menuRef.value.contains(e.target as Node)) close()
}

onMounted(() => document.addEventListener('click', handleOutsideClick))
onBeforeUnmount(() => document.removeEventListener('click', handleOutsideClick))

// #############
// Funciones
// #############
const close = () => {
  if (menuRef.value) menuRef.value.open = false
}

const isSelected = (key: DateRangePreset) => (key === 'custom' ? customOpen.value || range.value.preset === 'custom' : !customOpen.value && range.value.preset === key)

// #############
// Event handlers
// #############
/** Al abrir, el calendario aparece solo si el período ya es personalizado. */
const handleToggle = () => {
  if (!menuRef.value?.open) return
  customOpen.value = range.value.preset === 'custom'
  tentativeFrom.value = null
}

const handlePick = (key: DateRangePreset) => {
  if (key === 'custom') {
    customOpen.value = true
    return
  }
  customOpen.value = false
  range.value = { preset: key }
  close()
}

/** Cally entrega el día como fecha a medianoche UTC: se toma su parte 'AAAA-MM-DD' sin pasar a hora local. */
const handleRangeStart = (e: Event) => {
  const day = (e as CustomEvent<Date | undefined>).detail
  tentativeFrom.value = day ? day.toISOString().slice(0, 10) : null
}

/** El calendario confirma el rango al marcar el último día: 'desde/hasta'. */
const handleCalendarChange = (e: Event) => {
  const [from, to] = (e.target as HTMLElement & { value: string }).value.split('/')
  tentativeFrom.value = null
  if (!isDay(from) || !isDay(to)) return
  range.value = { preset: 'custom', from, to }
  close()
}
</script>

<template>
  <details ref="menuRef" class="dropdown dropdown-end" @toggle="handleToggle" @keydown.esc="close">
    <summary
      class="btn btn-sm trigger"
      :class="range.preset === 'all' ? 'btn-ghost' : 'btn-active'"
      :title="title"
      aria-label="Período"
    >
      <IconCalendar class="text-[1.05rem]" />
      <span v-if="fieldLabel && range.preset !== 'all'" class="field-prefix">{{ fieldLabel }}:</span>
      <span class="truncate">{{ label }}</span>
    </summary>

    <div class="dropdown-content panel bg-base-100">
      <div class="presets">
        <div v-if="fields" class="join w-full" role="group" aria-label="Fecha que se filtra">
          <button
            v-for="option in fields"
            :key="option.key"
            type="button"
            class="btn btn-xs join-item flex-1"
            :class="field === option.key ? 'btn-primary' : 'btn-ghost bg-base-200'"
            :aria-pressed="field === option.key"
            @click="field = option.key"
          >
            {{ option.label }}
          </button>
        </div>
        <ul class="menu menu-sm w-full p-0">
          <li v-for="preset in presets" :key="preset.key">
            <button type="button" :class="{ 'menu-active': isSelected(preset.key) }" @click="handlePick(preset.key)">
              {{ preset.label }}
              <span v-if="preset.key === 'custom'" class="ml-auto opacity-50" aria-hidden="true">›</span>
            </button>
          </li>
        </ul>
      </div>

      <!-- Personalizado: columna con el calendario (Cally) -->
      <div v-if="customOpen" class="custom">
        <p class="custom-text" aria-live="polite">{{ customText }}</p>
        <ClientOnly>
          <calendar-range
            class="cally"
            :value="calendarValue"
            :locale="settings.regional.locale"
            :first-day-of-week="settings.regional.weekStart === 'monday' ? 1 : 0"
            @rangestart="handleRangeStart"
            @change="handleCalendarChange"
          >
            <svg slot="previous" aria-label="Mes anterior" class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M15 6l-6 6 6 6" />
            </svg>
            <svg slot="next" aria-label="Mes siguiente" class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 6l6 6-6 6" />
            </svg>
            <calendar-month />
          </calendar-range>
        </ClientOnly>
      </div>
    </div>
  </details>
</template>

<style scoped>
.trigger {
  max-width: 20rem;
  font-weight: 500;
}

.field-prefix {
  opacity: 0.6;
}

.panel {
  z-index: 30;
  display: flex;
  margin-top: 0.25rem;
  border: 1px solid var(--color-base-300);
  border-radius: var(--radius-box);
  box-shadow: 0 12px 32px -12px rgb(0 0 0 / 0.25);
}

.presets {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  width: 15rem;
  padding: 0.5rem;
}

/* "Cierre estimado" en una línea */
.presets .join .btn {
  white-space: nowrap;
}

/* Columna del calendario: a la derecha de los rangos, separada por una línea (el menú crece hacia la izquierda) */
.custom {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.5rem;
  border-left: 1px solid var(--color-base-300);
}

.custom-text {
  padding: 0.25rem 0.5rem 0;
  font-size: 0.8125rem;
  font-weight: 600;
}
</style>
