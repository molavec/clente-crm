<script setup lang="ts">
// #############
// Composables
// #############
definePageMeta({ layout: false })
useHead({ title: 'Demos' })

// #############
// Constantes
// #############
const DEMOS = [
  {
    to: '/demo/deal',
    name: 'Página de deal',
    description: 'Variantes de la ficha de un deal: editorial, bento e híbrida.',
    count: 3,
  },
  {
    to: '/demo/colors',
    name: 'Colores',
    description: 'Paletas de color para el tema claro y oscuro: tinta y verde.',
    count: 2,
  },
  {
    to: '/demo/sidebar',
    name: 'Sidebar',
    description: 'Navegación lateral: riel con panel contextual o barra agrupada.',
    count: 2,
  },
  {
    to: '/demo/pipeline',
    name: 'Tablero',
    description: 'Tableros que aprovechan mejor el ancho: compacto, en carriles y enfocado.',
    count: 3,
  },
] as const
</script>

<template>
  <main class="page bg-base-200 text-base-content">
    <header class="intro">
      <p class="eyebrow">Referencias visuales</p>
      <h1>Demos</h1>
      <p class="lead">
        Propuestas de diseño para el CRM. Usan el tema de daisyUI (claro y oscuro)
        y datos de ejemplo: no se conectan a la base de datos.
      </p>
    </header>

    <ul class="demo-grid">
      <li v-for="demo in DEMOS" :key="demo.to">
        <NuxtLink :to="demo.to" class="demo bg-base-100">
          <span class="count">{{ demo.count }} variantes</span>
          <h2>{{ demo.name }}</h2>
          <p class="description">{{ demo.description }}</p>
          <span class="cta">Ver demos →</span>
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
.demo-grid,
.back {
  max-width: 64rem;
  margin-inline: auto;
}

.back {
  display: block;
  margin-top: 3rem;
  font-size: 0.875rem;
  color: color-mix(in oklab, var(--color-base-content) 55%, transparent);
}

.back:hover {
  color: var(--color-base-content);
}

.eyebrow,
.count {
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

.demo-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
  gap: 1.25rem;
  margin-top: 3rem;
  list-style: none;
  padding: 0;
}

.demo {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  height: 100%;
  padding: 1.75rem;
  border: 1px solid var(--color-base-300);
  border-radius: var(--radius-box);
  transition: border-color 200ms ease, transform 200ms ease;
}

.demo:hover {
  border-color: var(--color-primary);
  transform: translateY(-2px);
}

h2 {
  font-size: 1.5rem;
  font-weight: 650;
  letter-spacing: -0.02em;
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
</style>
