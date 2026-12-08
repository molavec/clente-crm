<script setup lang="ts">
// #############
// Composables
// #############
definePageMeta({ layout: false })
useHead({ title: 'Demo · Sidebar' })

// #############
// Constantes
// #############
const VARIANTS = [
  {
    to: '/demo/sidebar/riel',
    name: 'Riel + panel',
    tagline: 'Iconos a la izquierda, contexto al lado',
    description: 'Un riel angosto con las secciones y un panel que cambia según la sección: pipelines con cifras, vistas guardadas y un resumen. El panel se puede ocultar para ganar ancho en el tablero.',
    preview: 'rail',
  },
  {
    to: '/demo/sidebar/agrupada',
    name: 'Agrupada',
    tagline: 'Una columna, ordenada por grupos',
    description: 'Selector de espacio, búsqueda con atajo, acción principal y navegación en grupos (Ventas, Directorio, Favoritos). Se contrae a solo iconos con tooltips.',
    preview: 'grouped',
  },
] as const
</script>

<template>
  <main class="page bg-base-200 text-base-content">
    <header class="intro">
      <p class="eyebrow">Referencias visuales</p>
      <h1>Sidebar</h1>
      <p class="lead">
        Dos propuestas para la navegación lateral del CRM. Usan el tema de daisyUI
        (claro y oscuro) y datos de ejemplo: no se conectan a la base de datos.
      </p>
    </header>

    <ul class="sb-grid">
      <li v-for="variant in VARIANTS" :key="variant.to">
        <NuxtLink :to="variant.to" class="variant bg-base-100">
          <!-- Miniatura de la distribución -->
          <div class="thumb" :class="`thumb-${variant.preview}`" aria-hidden="true">
            <span class="t-rail" />
            <span class="t-panel" />
            <span class="t-content" />
          </div>
          <h2>{{ variant.name }}</h2>
          <p class="tagline">{{ variant.tagline }}</p>
          <p class="description">{{ variant.description }}</p>
          <span class="cta">Ver variante →</span>
        </NuxtLink>
      </li>
    </ul>

    <NuxtLink to="/deals" class="back">← Volver al CRM</NuxtLink>
  </main>
</template>

<style scoped>
.page {
  min-height: 100vh;
  padding: 5rem 1.5rem;
}

.intro,
.sb-grid,
.back {
  max-width: 64rem;
  margin-inline: auto;
}

.back {
  display: block;
}

.eyebrow {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: color-mix(in oklab, var(--color-base-content) 55%, transparent);
}

h1 {
  margin-top: 0.5rem;
  font-size: clamp(2.25rem, 5vw, 3.5rem);
  font-weight: 700;
  letter-spacing: -0.035em;
  line-height: 1.05;
}

.lead {
  margin-top: 1rem;
  max-width: 36rem;
  font-size: 1.0625rem;
  line-height: 1.6;
  color: color-mix(in oklab, var(--color-base-content) 70%, transparent);
}

.sb-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr));
  gap: 1.25rem;
  margin-top: 3rem;
  list-style: none;
  padding: 0;
}

.variant {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  height: 100%;
  padding: 1.75rem;
  border: 1px solid var(--color-base-300);
  border-radius: var(--radius-box);
  transition: border-color 200ms ease, transform 200ms ease;
}

.variant:hover {
  border-color: var(--color-primary);
  transform: translateY(-2px);
}

/* Miniatura */
.thumb {
  display: flex;
  gap: 0.375rem;
  height: 7rem;
  margin-bottom: 1rem;
  padding: 0.5rem;
  border-radius: 0.75rem;
  background: var(--color-base-200);
}

.thumb span {
  border-radius: 0.375rem;
}

.t-rail {
  width: 1.25rem;
  background: var(--color-primary);
}

.t-panel {
  width: 4.5rem;
  background: var(--color-base-100);
  border: 1px solid var(--color-base-300);
}

.t-content {
  flex: 1;
  background:
    linear-gradient(var(--color-base-300), var(--color-base-300)) 0.5rem 0.5rem / 40% 0.375rem no-repeat,
    var(--color-base-100);
  border: 1px solid var(--color-base-300);
}

.thumb-grouped .t-rail {
  display: none;
}

.thumb-grouped .t-panel {
  width: 5.5rem;
  background:
    linear-gradient(var(--color-primary), var(--color-primary)) 0.375rem 1.75rem / calc(100% - 0.75rem) 0.75rem no-repeat,
    var(--color-base-100);
}

h2 {
  font-size: 1.5rem;
  font-weight: 650;
  letter-spacing: -0.02em;
}

.tagline {
  font-weight: 500;
}

.description {
  flex: 1;
  font-size: 0.9375rem;
  line-height: 1.6;
  color: color-mix(in oklab, var(--color-base-content) 65%, transparent);
}

.cta {
  margin-top: 0.75rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-primary);
}

.back {
  margin-top: 3rem;
  font-size: 0.875rem;
  color: color-mix(in oklab, var(--color-base-content) 55%, transparent);
}

.back:hover {
  color: var(--color-base-content);
}
</style>
