<script setup lang="ts">
// #############
// Constantes
// #############
const STACK = [
  { name: 'Vue', icon: 'i-simple-icons-vuedotjs', color: '#42b883', text: 'Reactividad sin esfuerzo.', to: 'https://vuejs.org' },
  { name: 'Nuxt', icon: 'i-simple-icons-nuxt', color: '#00dc82', text: 'Full-stack, rápido y con SSR.', to: 'https://nuxt.com' },
  { name: 'daisyUI', icon: 'i-simple-icons-daisyui', color: '#5a0ef8', text: 'Componentes bonitos sobre Tailwind.', to: 'https://daisyui.com' },
  { name: 'Drizzle', icon: 'i-simple-icons-drizzle', color: '#c5f74f', text: 'SQL con tipos, sin magia.', to: 'https://orm.drizzle.team' },
  { name: 'PostgreSQL', icon: 'i-simple-icons-postgresql', color: '#4169e1', text: 'Datos sólidos como roca.', to: 'https://www.postgresql.org' },
]
</script>

<template>
  <LandingSection
    headline="Potenciado por"
    title="Hecho con herramientas que amamos."
    description="Nada exótico: el stack moderno de Vue, listo para que lo entiendas, lo extiendas y lo hagas tuyo."
  >
    <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
      <LandingReveal v-for="tech in STACK" :key="tech.name">
        <a
          :href="tech.to"
          target="_blank"
          rel="noopener"
          class="tech group"
          :style="{ '--brand': tech.color }"
        >
          <UIcon :name="tech.icon" class="logo size-12" />
          <span class="mt-4 font-semibold text-highlighted">{{ tech.name }}</span>
          <span class="mt-1 text-sm text-muted">{{ tech.text }}</span>
        </a>
      </LandingReveal>
    </div>
  </LandingSection>
</template>

<style scoped>
.tech {
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
  padding: 1.75rem 1rem;
  border: 1px solid var(--ui-border);
  border-radius: 1rem;
  text-align: center;
  transition: border-color 200ms ease, transform 200ms ease, box-shadow 200ms ease;
}

.logo {
  color: var(--ui-text-dimmed);
  transition: color 200ms ease, transform 200ms ease;
}

.tech:hover {
  border-color: var(--brand);
  box-shadow: 0 10px 40px -15px var(--brand);
  transform: translateY(-4px);
}

.tech:hover .logo {
  color: var(--brand);
  transform: scale(1.08);
}
</style>
