<script setup lang="ts">
const drawerOpen = ref(false)
const route = useRoute()

// En móvil el sidebar es un drawer: se cierra al navegar
watch(() => route.fullPath, () => (drawerOpen.value = false))

// Activo por sección (incluye detalle, nuevo y editar): el active-class de
// NuxtLink solo marca la ruta exacta porque las páginas no están anidadas
const section = computed(() => route.path.split('/')[1] ?? '')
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
        <span class="font-bold ml-2">Mini CRM</span>
      </header>

      <main class="content">
        <slot />
      </main>

      <AppToaster />
      <ConfirmDialog />
    </div>

    <div class="drawer-side z-20">
      <label for="app-drawer" class="drawer-overlay" aria-label="Cerrar menú" />
      <aside class="sidebar bg-base-100 border-r border-base-300">
        <NuxtLink to="/deals" class="brand">Mini CRM</NuxtLink>

        <ul class="menu w-full">
          <li>
            <details open>
              <summary :class="{ 'font-semibold': section === 'deals' }">
                <svg class="icon" viewBox="0 0 24 24"><path d="M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v6h-4z" /></svg>
                Deals
              </summary>
              <!-- Submenú de funnels: por ahora solo existe el pipeline principal -->
              <ul>
                <li>
                  <NuxtLink to="/deals" :class="{ 'menu-active': section === 'deals' }">Pipeline principal</NuxtLink>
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
</style>
