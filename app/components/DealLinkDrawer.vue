<script setup lang="ts">
/**
 * Drawer para vincular deals a un contacto: arriba el formulario para crear uno
 * nuevo; abajo todos los deals, filtrados por el título que se va escribiendo.
 */
const props = defineProps<{ open: boolean, contactId: string, contactName: string }>()
const emit = defineEmits<{ close: [], linked: [] }>()

const toast = useToast()
const { confirm } = useConfirm()

const form = reactive({ title: '', value: 0, stageId: '' })
const saving = ref(false)
const titleInput = ref<HTMLInputElement>()

// El tablero trae todas las etapas con sus deals (y el contacto de cada uno)
const { data: board, pending, execute } = useFetch<BoardStage[]>('/api/board', {
  immediate: false,
  server: false,
  default: () => [],
})

const stages = computed(() => board.value.map(({ id, name }) => ({ id, name })))
const allDeals = computed(() => board.value.flatMap((s) => s.deals.map((d) => ({ ...d, stage: s }))))

watch(() => props.open, async (open) => {
  if (!open) return
  Object.assign(form, { title: '', value: 0, stageId: '' })
  await execute()
  form.stageId ||= stages.value[0]?.id ?? ''
  await nextTick()
  titleInput.value?.focus()
})

const results = computed(() => {
  return allDeals.value.filter((d) => matchesSearch(form.title, [d.title]))
})

async function create() {
  if (!form.title.trim() || !form.stageId || saving.value) return
  saving.value = true
  try {
    const deal = await $fetch<{ title: string }>('/api/deals', {
      method: 'POST',
      body: { title: form.title, value: form.value || 0, stageId: form.stageId, contactId: props.contactId },
    })
    toast.success(`Deal "${deal.title}" creado`)
    emit('linked')
    emit('close')
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo crear el deal'))
  } finally {
    saving.value = false
  }
}

async function link(deal: (typeof allDeals.value)[number]) {
  if (saving.value || deal.contactId === props.contactId) return
  if (deal.contact) {
    const ok = await confirm({
      title: `¿Reasignar "${deal.title}"?`,
      message: `Dejará de estar asociado a ${deal.contact.name} y pasará a ${props.contactName}.`,
      confirmLabel: 'Reasignar',
    })
    if (!ok) return
  }
  saving.value = true
  try {
    // 'as string': Nitro confunde /api/deals/${id} con /api/deals/move (solo PATCH)
    await $fetch(`/api/deals/${deal.id}` as string, { method: 'PATCH', body: { contactId: props.contactId } })
    toast.success(`"${deal.title}" vinculado a ${props.contactName}`)
    emit('linked')
    emit('close')
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo vincular el deal'))
  } finally {
    saving.value = false
  }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) emit('close')
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="open" class="backdrop" @click="emit('close')" />
    </Transition>
    <Transition name="slide">
      <aside v-if="open" class="panel bg-base-100" role="dialog" aria-label="Vincular deal">
        <header class="flex items-start justify-between gap-2">
          <div>
            <p class="text-xs uppercase tracking-wider opacity-60">{{ contactName }}</p>
            <h2 class="text-xl font-bold">Vincular deal</h2>
          </div>
          <button class="btn btn-sm btn-ghost btn-square" aria-label="Cerrar" @click="emit('close')">✕</button>
        </header>

        <!-- Nuevo deal: el título también filtra la lista de abajo -->
        <form class="flex flex-col gap-3" @submit.prevent="create">
          <label class="flex flex-col gap-1">
            <span class="text-sm opacity-70">Título *</span>
            <input ref="titleInput" v-model="form.title" class="input w-full" required maxlength="300" placeholder="Título del deal">
          </label>
          <div class="grid grid-cols-2 gap-3">
            <label class="flex flex-col gap-1">
              <span class="text-sm opacity-70">Valor</span>
              <input v-model.number="form.value" type="number" min="0" step="1" class="input w-full">
            </label>
            <label class="flex flex-col gap-1">
              <span class="text-sm opacity-70">Etapa</span>
              <select v-model="form.stageId" class="select w-full" required>
                <option v-for="s in stages" :key="s.id" :value="s.id">{{ s.name }}</option>
              </select>
            </label>
          </div>
          <button type="submit" class="btn btn-primary self-end" :disabled="saving || !form.title.trim() || !form.stageId">
            <span v-if="saving" class="loading loading-spinner loading-sm" />
            Guardar nuevo
          </button>
        </form>

        <div class="divider my-0 text-xs opacity-60">o elige uno existente</div>

        <p v-if="pending" class="text-sm opacity-60">Cargando deals…</p>
        <p v-else-if="results.length === 0" class="text-sm opacity-60">
          Ningún deal coincide. Guarda el nuevo con el formulario de arriba.
        </p>
        <ul v-else class="list bg-base-200 rounded-box">
          <li v-for="deal in results" :key="deal.id" class="list-row items-center">
            <div class="min-w-0">
              <p class="font-medium truncate">{{ deal.title }}</p>
              <p class="text-xs opacity-60 truncate">
                {{ deal.stage.name }} · {{ formatMoney(deal.value) }}
              </p>
              <p class="text-xs opacity-60 truncate">{{ deal.contact?.name ?? 'Sin contacto' }}</p>
            </div>
            <span v-if="deal.contactId === contactId" class="badge badge-sm badge-ghost">Ya vinculado</span>
            <button v-else class="btn btn-xs" :disabled="saving" @click="link(deal)">Vincular</button>
          </li>
        </ul>
      </aside>
    </Transition>
  </Teleport>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 40;
  background: rgb(0 0 0 / 0.35);
}

.panel {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 50;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  width: min(30rem, 100vw);
  overflow-y: auto;
  padding: 1.5rem;
  border-left: 1px solid var(--color-base-300);
}

.list-row {
  grid-template-columns: minmax(0, 1fr) auto;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 200ms ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-enter-active,
.slide-leave-active {
  transition: transform 220ms ease;
}

.slide-enter-from,
.slide-leave-to {
  transform: translateX(100%);
}
</style>
