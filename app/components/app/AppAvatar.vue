<script setup lang="ts">
/**
 * Iniciales de una persona o empresa en un círculo (personas) o cuadrado (empresas).
 * Decorativo: el nombre siempre aparece al lado, así que se oculta a lectores de pantalla.
 */

// #############
// Props & emits
// #############
const props = withDefaults(defineProps<{
  name: string
  shape?: 'circle' | 'square'
  size?: 'xs' | 'sm' | 'md' | 'lg'
  /** neutral: logo de empresa; primary: contacto principal; muted: resto; gradient: ficha del contacto. */
  tone?: 'neutral' | 'primary' | 'muted' | 'gradient'
}>(), { shape: 'circle', size: 'md', tone: 'muted' })

// #############
// Computed
// #############
const text = computed(() => initials(props.name))
</script>

<template>
  <span class="avatar-initials" :class="[shape, size, tone]" aria-hidden="true">{{ text }}</span>
</template>

<style scoped>
.avatar-initials {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 1;
}

.circle {
  border-radius: 9999px;
}

.square {
  border-radius: 25%;
}

.xs {
  width: 1.5rem;
  height: 1.5rem;
  font-size: 0.625rem;
}

.sm {
  width: 2rem;
  height: 2rem;
  font-size: 0.6875rem;
}

.md {
  width: 2.25rem;
  height: 2.25rem;
  font-size: 0.75rem;
}

.lg {
  width: 3.5rem;
  height: 3.5rem;
  font-size: 1.125rem;
  font-weight: 650;
}

.neutral {
  background: var(--color-base-content);
  color: var(--color-base-100);
}

.primary {
  background: var(--color-primary);
  color: var(--color-primary-content);
}

.muted {
  background: var(--color-base-300);
  color: var(--color-base-content);
}

.gradient {
  /* Verde → azul: ambos claros, así el texto oscuro (primary-content) contrasta en los dos temas */
  background: linear-gradient(135deg, var(--color-primary), var(--color-accent));
  color: var(--color-primary-content);
}
</style>
