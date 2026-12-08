<script setup lang="ts">
// #############
// Composables
// #############
useHead({ title: 'Demo · Tablero' })

// #############
// Constantes
// #############
const VARIANTS = [
  {
    to: '/demo/pipeline/compacta',
    name: 'Compacta',
    tagline: 'Una superficie, columnas separadas por líneas',
    description: 'Sin fondo por columna ni espacio entre ellas, y menos padding: las tarjetas ganan casi todo el ancho de la columna. La etapa se marca con una franja de color arriba y en el borde de cada tarjeta.',
  },
  {
    to: '/demo/pipeline/carriles',
    name: 'Carriles',
    tagline: 'A todo el ancho, columnas de ancho fijo',
    description: 'El tablero llega a los bordes del contenido y cada etapa es un carril de 17,5rem. Las tarjetas nunca se comprimen: si no caben, se desplaza en horizontal con la línea de arriba.',
  },
  {
    to: '/demo/pipeline/enfocada',
    name: 'Enfocada',
    tagline: 'El ancho para las etapas con trabajo',
    description: 'Ganado, Perdido y las etapas vacías se contraen a una franja vertical con su cantidad y monto; las abiertas con deals se reparten el resto. Un clic abre o cierra cada etapa.',
  },
]
</script>

<template>
  <div class="page">
    <header>
      <p class="eyebrow">Referencias visuales</p>
      <h1>Tablero</h1>
      <p class="lead">
        Tres formas de aprovechar mejor el ancho del tablero. Se ven dentro del layout real, con datos de ejemplo,
        el scroll superpuesto (línea verde arriba y en cada columna) y los colores de etapa en degradado.
      </p>
    </header>

    <ul class="variants">
      <li v-for="variant in VARIANTS" :key="variant.to">
        <NuxtLink :to="variant.to" class="variant">
          <h2>{{ variant.name }}</h2>
          <p class="tagline">{{ variant.tagline }}</p>
          <p class="description">{{ variant.description }}</p>
          <span class="cta">Ver variante →</span>
        </NuxtLink>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.page {
  max-width: 64rem;
}

.eyebrow {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--color-primary);
}

h1 {
  margin-top: 0.25rem;
  font-size: 2rem;
  font-weight: 700;
  letter-spacing: -0.03em;
}

.lead {
  max-width: 40rem;
  margin-top: 0.5rem;
  line-height: 1.6;
  opacity: 0.7;
}

.variants {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
  gap: 1rem;
  margin-top: 2rem;
}

.variant {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  height: 100%;
  padding: 1.5rem;
  border: 1px solid var(--color-base-300);
  border-radius: var(--radius-box);
  background: var(--color-base-100);
  transition: border-color 200ms ease, transform 200ms ease;
}

.variant:hover {
  border-color: var(--color-primary);
  transform: translateY(-2px);
}

h2 {
  font-size: 1.25rem;
  font-weight: 650;
}

.tagline {
  font-weight: 500;
}

.description {
  flex: 1;
  font-size: 0.875rem;
  line-height: 1.6;
  opacity: 0.7;
}

.cta {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-primary);
}
</style>
