<script setup lang="ts">
const route = useRoute()
const id = computed(() => String(route.params.id))
const toast = useToast()
const { confirm } = useConfirm()

const { data: deal, error } = await useFetch<DealDetail>(() => `/api/deals/${id.value}`)

useHead({ title: () => deal.value?.title ?? 'Deal' })

async function remove() {
  if (!deal.value) return
  const ok = await confirm({
    title: `¿Eliminar "${deal.value.title}"?`,
    message: 'Se borrarán también su historial y sus notas. Esta acción no se puede deshacer.',
    confirmLabel: 'Eliminar',
    danger: true,
  })
  if (!ok) return
  try {
    // 'as string': Nitro confunde /api/deals/${id} con /api/deals/move (solo PATCH)
    await $fetch(`/api/deals/${id.value}` as string, { method: 'DELETE' })
    toast.success(`Deal "${deal.value.title}" eliminado`)
    await navigateTo('/deals')
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo eliminar el deal'))
  }
}
</script>

<template>
  <div>
    <AppBreadcrumbs :items="[{ label: 'Pipeline principal', to: '/deals' }, { label: deal?.title ?? '…' }]" />

    <div v-if="error" class="alert alert-error">
      {{ error.statusCode === 404 ? 'El deal no existe.' : 'No se pudo cargar el deal.' }}
    </div>

    <template v-else-if="deal">
      <header class="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <span class="badge badge-sm" :class="deal.stage.color">{{ deal.stage.name }}</span>
          <h1 class="text-2xl font-bold mt-1">{{ deal.title }}</h1>
          <p class="font-mono text-lg opacity-80">{{ formatMoney(deal.value) }}</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <NuxtLink :to="{ path: '/deals', query: { deal: deal.id } }" class="btn btn-sm">Ver en el tablero</NuxtLink>
          <NuxtLink :to="`/deals/${deal.id}/edit`" class="btn btn-sm">Editar</NuxtLink>
          <button class="btn btn-sm btn-error btn-outline" @click="remove">Eliminar</button>
        </div>
      </header>

      <div class="layout">
        <div class="column">
          <section class="card bg-base-100 shadow-sm">
            <div class="card-body">
              <dl class="facts">
                <dt>Contacto</dt>
                <dd>
                  <NuxtLink v-if="deal.contact" :to="`/contacts/${deal.contact.id}`" class="link">{{ deal.contact.name }}</NuxtLink>
                  <span v-else class="opacity-60">Sin contacto</span>
                </dd>
                <template v-if="deal.contact?.email">
                  <dt>Email</dt>
                  <dd><a :href="`mailto:${deal.contact.email}`" class="link">{{ deal.contact.email }}</a></dd>
                </template>
                <dt>Empresa</dt>
                <dd>
                  <NuxtLink v-if="deal.company" :to="`/companies/${deal.company.id}`" class="link">{{ deal.company.name }}</NuxtLink>
                  <span v-else class="opacity-60">—</span>
                </dd>
                <dt>Creado</dt>
                <dd>{{ formatDateTime(deal.createdAt) }}</dd>
                <dt>Actualizado</dt>
                <dd>{{ formatDateTime(deal.updatedAt) }}</dd>
              </dl>
            </div>
          </section>

          <section class="card bg-base-100 shadow-sm">
            <div class="card-body">
              <ActivityTimeline :deal-id="deal.id" />
            </div>
          </section>
        </div>

        <section class="card bg-base-100 shadow-sm">
          <div class="card-body">
            <NotesPanel :url="`/api/deals/${deal.id}/notes`" />
          </div>
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.layout {
  display: grid;
  gap: 1.5rem;
  grid-template-columns: minmax(0, 1fr);
}

@media (min-width: 1024px) {
  .layout {
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    align-items: start;
  }
}

.column {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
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
</style>
