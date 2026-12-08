<script setup lang="ts">
// #############
// Composables
// #############
const route = useRoute()
const toast = useToast()
const pipelinesApi = usePipelines()

// #############
// Estado reactivo
// #############
const drawerOpen = ref(false)
const creating = ref(false)

// #############
// Carga de datos
// #############
const { data: pipelines } = await usePipelineList()

// #############
// Computed
// #############
// Activo por sección (incluye detalle, nuevo y editar): el active-class de
// NuxtLink solo marca la ruta exacta porque las páginas no están anidadas
const section = computed(() => route.path.split('/')[1] ?? '')

/** Pipeline del tablero abierto: el de ?pipeline=<id> o, sin él, el primero. */
const boardPipelineId = computed(() => {
  if (route.path !== '/deals') return null
  return typeof route.query.pipeline === 'string' ? route.query.pipeline : pipelines.value[0]?.id ?? null
})

/** Pipeline cuya configuración está abierta (/pipelines/<id>). */
const settingsPipelineId = computed(() => (section.value === 'pipelines' ? String(route.params.id ?? '') : null))

// #############
// Watchers
// #############
// En móvil el sidebar es un drawer: se cierra al navegar
watch(() => route.fullPath, () => (drawerOpen.value = false))

// #############
// Event handlers
// #############
// Crea el pipeline con las etapas por defecto y abre su configuración para nombrarlo
const handleNewPipeline = async () => {
  if (creating.value) return
  creating.value = true
  try {
    const pipeline = await pipelinesApi.create()
    await refreshPipelineList()
    toast.success(`Pipeline "${pipeline.name}" creado con las etapas por defecto`)
    await navigateTo(`/pipelines/${pipeline.id}`)
  } catch (e) {
    toast.error(getErrorMessage(e, 'No se pudo crear el pipeline'))
  } finally {
    creating.value = false
  }
}
</script>

<template>
  <div class="drawer lg:drawer-open">
    <input id="app-drawer" v-model="drawerOpen" type="checkbox" class="drawer-toggle">

    <div class="drawer-content bg-base-200 flex flex-col">
      <!-- Barra superior solo en móvil, con el botón que abre el sidebar -->
      <header class="navbar bg-base-100 shadow-sm lg:hidden">
        <label for="app-drawer" class="btn btn-square btn-ghost" aria-label="Abrir menú">
          <svg class="icon" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
        </label>
        <span class="font-bold ml-2">Nuxt CRM</span>
      </header>

      <main class="content">
        <slot />
      </main>

      <AppToaster />
      <AppConfirmDialog />
    </div>

    <div class="drawer-side z-20">
      <label for="app-drawer" class="drawer-overlay" aria-label="Cerrar menú" />
      <aside class="sidebar bg-base-100 border-r border-base-300">
        <NuxtLink to="/deals" class="brand">Nuxt CRM</NuxtLink>

        <ul class="menu w-full">
          <li>
            <details open>
              <summary :class="{ 'font-semibold': section === 'deals' }">
                <svg class="icon" viewBox="0 0 24 24"><path d="M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v6h-4z" /></svg>
                Deals
              </summary>
              <!-- Submenú de funnels: cada pipeline abre su tablero (la configuración se abre desde el ⚙ del tablero) -->
              <ul>
                <li v-for="p in pipelines" :key="p.id">
                  <NuxtLink :to="{ path: '/deals', query: { pipeline: p.id } }" class="min-w-0" :class="{ 'menu-active': boardPipelineId === p.id || settingsPipelineId === p.id }">
                    <span class="truncate">{{ p.name }}</span>
                  </NuxtLink>
                </li>
                <li>
                  <button type="button" class="new-pipeline" :disabled="creating" @click="handleNewPipeline">+ Nuevo pipeline</button>
                </li>
              </ul>
            </details>
          </li>
          <li>
            <NuxtLink to="/contacts" :class="{ 'menu-active': section === 'contacts' }">
              <svg class="icon" viewBox="0 0 24 24"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20a8 8 0 0 1 16 0" /></svg>
              Contactos
            </NuxtLink>
          </li>
          <li>
            <NuxtLink to="/companies" :class="{ 'menu-active': section === 'companies' }">
              <svg class="icon" viewBox="0 0 24 24"><path d="M4 20V6l8-3v17M12 9h8v11M8 8v.01M8 12v.01M8 16v.01M16 13v.01M16 17v.01M2 20h20" /></svg>
              Empresas
            </NuxtLink>
          </li>
        </ul>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.sidebar {
  width: 16rem;
  min-height: 100%;
  display: flex;
  flex-direction: column;
}

.brand {
  display: block;
  padding: 1.25rem 1.5rem 0.75rem;
  font-size: 1.25rem;
  font-weight: 700;
}

.content {
  flex: 1;
  padding: 1.5rem;
  min-width: 0; /* permite que el tablero haga scroll horizontal dentro del contenido */
}

.icon {
  width: 1.125rem;
  height: 1.125rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* Acción secundaria del submenú: tenue hasta pasar el cursor */
.new-pipeline {
  color: color-mix(in oklab, var(--color-base-content) 55%, transparent);
}

.new-pipeline:hover,
.new-pipeline:focus-visible {
  color: var(--color-base-content);
}
</style>
