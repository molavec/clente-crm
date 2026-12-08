<script setup lang="ts">
definePageMeta({ layout: false })
useHead({ title: 'Demo · Página de deal' })

const variants = [
  {
    to: '/demo/deal/editorial',
    name: 'Editorial',
    tagline: 'Clara, tipográfica y con mucho aire',
    description: 'Jerarquía guiada por la tipografía, una sola columna de lectura y un riel lateral discreto. Pensada para leer el estado del negocio de un vistazo.',
    swatches: ['#fafaf9', '#1c1917', '#e7e5e4', '#ea580c'],
  },
  {
    to: '/demo/deal/bento',
    name: 'Bento',
    tagline: 'Oscura, modular y orientada a datos',
    description: 'Cuadrícula de tarjetas con métricas grandes, progreso del embudo y actividad. Cada bloque responde a una pregunta del vendedor.',
    swatches: ['#0b0b0f', '#17171d', '#a78bfa', '#34d399'],
  },
  {
    to: '/demo/deal/hibrida',
    name: 'Híbrida',
    tagline: 'La piel de Bento con la estructura de Editorial',
    description: 'Encabezado tipográfico con cifras y etapas, una tarjeta lateral a la izquierda con contacto, empresa y detalles, y la actividad como columna principal.',
    swatches: ['#0b0b0f', '#1c1c24', '#a78bfa', '#ededf2'],
  },
]
</script>

<template>
  <main class="page">
    <header class="intro">
      <p class="eyebrow">Referencias visuales</p>
      <h1>Página de deal</h1>
      <p class="lead">
        Tres propuestas de diseño para el detalle de una oportunidad.
        Usan datos de ejemplo: no se conectan a la base de datos.
      </p>
    </header>

    <ul class="dx-grid">
      <li v-for="variant in variants" :key="variant.to">
        <NuxtLink :to="variant.to" class="variant">
          <div class="swatches">
            <span v-for="color in variant.swatches" :key="color" :style="{ background: color }" />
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
  max-width: 64rem;
  margin: 0 auto;
  padding: 5rem 1.5rem;
  font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  color: #18181b;
  background: #ffffff;
}

.eyebrow {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #71717a;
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
  color: #52525b;
}

.dx-grid {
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
  border: 1px solid #e4e4e7;
  border-radius: 1.25rem;
  color: inherit;
  text-decoration: none;
  transition: border-color 200ms ease, transform 200ms ease, box-shadow 200ms ease;
}

.variant:hover {
  border-color: #a1a1aa;
  transform: translateY(-2px);
  box-shadow: 0 12px 32px -16px rgb(0 0 0 / 0.25);
}

.swatches {
  display: flex;
  gap: 0.375rem;
  margin-bottom: 1rem;
}

.swatches span {
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 9999px;
  box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.08);
}

h2 {
  font-size: 1.5rem;
  font-weight: 650;
  letter-spacing: -0.02em;
}

.tagline {
  font-weight: 500;
  color: #3f3f46;
}

.description {
  flex: 1;
  font-size: 0.9375rem;
  line-height: 1.6;
  color: #71717a;
}

.cta {
  margin-top: 0.75rem;
  font-size: 0.875rem;
  font-weight: 600;
}

.back {
  display: inline-block;
  margin-top: 3rem;
  font-size: 0.875rem;
  color: #71717a;
  text-decoration: none;
}

.back:hover {
  color: #18181b;
}
</style>
