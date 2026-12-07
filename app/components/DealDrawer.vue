<script setup lang="ts">
const props = defineProps<{ dealId: string | null }>()
const emit = defineEmits<{ close: [] }>()

const { data: deal, error, execute } = useFetch<DealDetail>(() => `/api/deals/${props.dealId}`, {
  immediate: false,
  watch: false,
})

// Carga el deal cada vez que se abre el panel con otro id
watch(() => props.dealId, (id) => { if (id) execute() }, { immediate: true })

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.dealId) emit('close')
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="dealId" class="backdrop" @click="emit('close')" />
    </Transition>
    <Transition name="slide">
      <aside v-if="dealId" class="panel bg-base-100 shadow-xl" role="dialog" aria-label="Detalle del deal">
        <header class="flex items-start justify-between gap-2">
          <div v-if="deal && deal.id === dealId">
            <span class="badge badge-sm" :class="deal.stage.color">{{ deal.stage.name }}</span>
            <h2 class="text-xl font-bold mt-1">{{ deal.title }}</h2>
          </div>
          <div v-else class="skeleton h-12 w-48" />
          <button class="btn btn-sm btn-ghost btn-square" aria-label="Cerrar" @click="emit('close')">✕</button>
        </header>

        <div v-if="error" class="alert alert-error text-sm">No se pudo cargar el deal.</div>

        <template v-else-if="deal && deal.id === dealId">
          <dl class="facts">
            <dt>Valor</dt>
            <dd class="font-mono">{{ formatMoney(deal.value) }}</dd>
            <dt>Contacto</dt>
            <dd>
              <NuxtLink v-if="deal.contact" :to="`/contacts/${deal.contact.id}`" class="link">{{ deal.contact.name }}</NuxtLink>
              <span v-else class="opacity-60">Sin contacto</span>
            </dd>
            <dt>Empresa</dt>
            <dd>
              <NuxtLink v-if="deal.company" :to="`/companies/${deal.company.id}`" class="link">{{ deal.company.name }}</NuxtLink>
              <span v-else class="opacity-60">—</span>
            </dd>
            <dt>Creado</dt>
            <dd>{{ formatDateTime(deal.createdAt) }}</dd>
          </dl>

          <div class="flex gap-2">
            <NuxtLink :to="`/deals/${deal.id}`" class="btn btn-sm btn-primary">Abrir deal</NuxtLink>
            <NuxtLink :to="`/deals/${deal.id}/edit`" class="btn btn-sm">Editar</NuxtLink>
          </div>

          <div class="divider my-0" />

          <!-- :key fuerza recargar las notas al cambiar de deal -->
          <NotesPanel :key="deal.id" :url="`/api/deals/${deal.id}/notes`" />
        </template>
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
  width: min(28rem, 100vw);
  overflow-y: auto;
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.facts {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.375rem 1rem;
  font-size: 0.875rem;
}

.facts dt {
  opacity: 0.6;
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
