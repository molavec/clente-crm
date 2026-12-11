<script setup lang="ts">
// #############
// Composables
// #############
const route = useRoute()
const settings = useAppSettings()

// #############
// Estado reactivo
// #############
const drawerOpen = ref(false)

// #############
// Watchers
// #############
// En móvil el sidebar es un drawer: se cierra al navegar
watch(() => route.fullPath, () => (drawerOpen.value = false))
</script>

<template>
  <div class="drawer lg:drawer-open">
    <input id="app-drawer" v-model="drawerOpen" type="checkbox" class="drawer-toggle">

    <div class="drawer-content bg-base-200 flex flex-col">
      <!-- Barra superior solo en móvil, con el botón que abre el sidebar -->
      <header class="navbar bg-base-100 shadow-sm lg:hidden">
        <label for="app-drawer" class="btn btn-square btn-ghost" aria-label="Abrir menú">
          <IconMenu class="icon" />
        </label>
        <span class="font-semibold ml-2">{{ settings.organization.name }}</span>
      </header>

      <AppDemoBanner />

      <main class="content">
        <slot />
      </main>

      <AppToaster />
      <AppConfirmDialog />
      <AppViewDialog />
    </div>

    <!-- Riel de secciones + panel de la sección (en móvil, como drawer) -->
    <div class="drawer-side z-20">
      <label for="app-drawer" class="drawer-overlay" aria-label="Cerrar menú" />
      <AppSidebar />
    </div>
  </div>
</template>

<style scoped>
.content {
  flex: 1;
  padding: 1.5rem;
  min-width: 0; /* permite que el tablero haga scroll horizontal dentro del contenido */
}

.icon {
  font-size: 1.125rem;
}
</style>
