<script setup lang="ts">
// #############
// Composables
// #############
definePageMeta({ layout: false })
useHead({ title: 'Demo · Colores' })

// #############
// Constantes
// #############
const VARIANTS = [
  {
    to: '/demo/colors/verde',
    name: 'Verde Nuxt',
    tagline: 'El verde de la marca manda',
    description: 'Verde #00DC82 como color principal sobre azul noche #020420. Botones, foco, selección y la sección activa en verde. Más enérgica y reconocible.',
    swatches: ['#020420', '#0a0f2c', '#00dc82', '#3b82f6', '#f1f5f9'],
  },
  {
    to: '/demo/colors/tinta',
    name: 'Tinta y menta',
    tagline: 'Azul noche sobrio, verde como acento',
    description: 'Los botones van en azul noche (o en blanco sobre oscuro) y el verde se reserva para lo activo, el foco y lo positivo. Más calmada para usar todo el día.',
    swatches: ['#080b24', '#111633', '#f1f5f9', '#00dc82', '#94a3b8'],
  },
]
</script>

<template>
  <main class="page">
    <header class="intro">
      <p class="eyebrow">Referencias visuales</p>
      <h1>Colores</h1>
      <p class="lead">
        Dos paletas inspiradas en los colores de Nuxt, cada una en modo claro y oscuro.
        Se aplican como variables de daisyUI sobre una vista de ejemplo del CRM: no cambian el tema de la app.
      </p>
    </header>

    <ul class="grid-variants">
      <li v-for="variant in VARIANTS" :key="variant.to">
        <NuxtLink :to="variant.to" class="variant">
          <div class="swatches">
            <span v-for="color in variant.swatches" :key="color" :style="{ background: color }" :title="color" />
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
/* Página en los colores de Nuxt (azul noche + verde), independiente del tema de la app */
.page {
  min-height: 100vh;
  padding: 5rem 1.5rem;
  background:
    radial-gradient(48rem 24rem at 80% -10%, rgb(0 220 130 / 0.14), transparent 60%),
    #020420;
  color: #f1f5f9;
}

.intro,
.grid-variants,
.back {
  max-width: 64rem;
  margin-inline: auto;
}

.eyebrow {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #00dc82;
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
  max-width: 38rem;
  font-size: 1.0625rem;
  line-height: 1.6;
  color: #94a3b8;
}

.grid-variants {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr));
  gap: 1.25rem;
  margin-top: 3rem;
}

.variant {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  height: 100%;
  padding: 1.75rem;
  border: 1px solid #1c2442;
  border-radius: 1rem;
  background: #0a0f2c;
  transition: border-color 200ms ease, transform 200ms ease;
}

.variant:hover {
  border-color: #00dc82;
  transform: translateY(-2px);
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
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.12);
}

h2 {
  font-size: 1.5rem;
  font-weight: 650;
  letter-spacing: -0.02em;
}

.tagline {
  font-weight: 500;
  color: #e2e8f0;
}

.description {
  flex: 1;
  font-size: 0.9375rem;
  line-height: 1.6;
  color: #94a3b8;
}

.cta {
  margin-top: 0.75rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: #00dc82;
}

.back {
  display: block;
  margin-top: 3rem;
  font-size: 0.875rem;
  color: #94a3b8;
}

.back:hover {
  color: #f1f5f9;
}
</style>
