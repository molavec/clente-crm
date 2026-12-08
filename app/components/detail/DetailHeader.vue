<script setup lang="ts">
/**
 * Encabezado de las fichas (deal, contacto, empresa):
 * migas · título + cifras · datos clave + acciones · pie opcional (p. ej. la barra de etapas).
 * Slots: `title` (dentro del h1), `figures`, `meta`, `actions` y el default como pie.
 */

// #############
// Props & emits
// #############
defineProps<{ crumbs: Breadcrumb[] }>()
</script>

<template>
  <header class="card header-glow">
    <div class="card-body head">
      <AppBreadcrumbs class="crumbs-in" :items="crumbs" />
      <div class="row">
        <h1><slot name="title" /></h1>
        <slot name="figures" />
      </div>

      <div class="row row-2">
        <p class="meta"><slot name="meta" /></p>
        <div class="flex flex-wrap gap-2"><slot name="actions" /></div>
      </div>

      <div v-if="$slots.default" class="foot">
        <slot />
      </div>
    </div>
  </header>
</template>

<style scoped>
.head {
  padding: 1.75rem;
}

/* Migas dentro del encabezado: sin el aire que traen por defecto */
.head .crumbs-in {
  margin: -0.5rem 0 0.25rem;
  padding-block: 0;
}

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem 2.5rem;
}

.row h1 {
  flex: 1 1 22rem;
  min-width: 0;
  font-size: clamp(1.75rem, 3.5vw, 2.5rem);
  font-weight: 650;
  line-height: 1.1;
  letter-spacing: -0.035em;
}

.row-2 {
  align-items: center;
  margin-top: 0.5rem;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  color: color-mix(in oklab, var(--color-base-content) 65%, transparent);
}

.foot {
  margin-top: 1.25rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--color-base-300);
}
</style>
