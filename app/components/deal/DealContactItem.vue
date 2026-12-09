<script setup lang="ts">
/**
 * Fila de un contacto del deal: avatar (resaltado si es el principal), nombre,
 * estrella del principal, cargo · empresa, y ✉/☎ tenues que se activan al pasar el cursor.
 * El slot `actions` (p. ej. marcar principal y quitar) aparece solo al pasar el cursor.
 */

// #############
// Props & emits
// #############
withDefaults(defineProps<{
  contact: DealContact
  /** Mostrar la estrella del principal (no hace falta si es el único contacto). */
  showStar?: boolean
}>(), { showStar: true })
</script>

<template>
  <li class="person">
    <AppAvatar :name="contact.name" :tone="contact.isPrimary ? 'primary' : 'muted'" />
    <div class="min-w-0 flex-1">
      <p class="flex items-center gap-1.5 min-w-0">
        <NuxtLink :to="`/contacts/${contact.id}`" class="font-semibold link link-hover truncate">{{ contact.name }}</NuxtLink>
        <span v-if="contact.isPrimary && showStar" class="star text-warning" title="Contacto principal">
          <IconStar filled />
          <span class="sr-only">Principal</span>
        </span>
      </p>
      <p v-if="contact.role || contact.company" class="muted truncate">
        {{ [contact.role, contact.company?.name].filter(Boolean).join(' · ') }}
      </p>
    </div>
    <div class="reach">
      <a v-if="contact.email" :href="contactHref('email', contact.email)" class="btn btn-xs btn-ghost btn-square" :title="`Escribir a ${contact.email}`">✉</a>
      <a v-if="contact.phone" :href="contactHref('phone', contact.phone)" class="btn btn-xs btn-ghost btn-square" :title="`Llamar a ${contact.phone}`">☎</a>
    </div>
    <div v-if="$slots.actions" class="manage">
      <slot name="actions" />
    </div>
  </li>
</template>

<style scoped>
.person {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  margin: 0 -0.5rem;
  padding: 0.375rem 0.5rem;
  border-radius: var(--radius-field);
}

.person:hover {
  background: var(--color-base-200);
}

.muted {
  font-size: 0.8125rem;
  opacity: 0.6;
}

.star {
  display: inline-flex;
  flex-shrink: 0;
  font-size: 0.8125rem;
}

/* Escribir/llamar siempre a mano pero tenues; administrar solo al pasar el cursor */
.reach,
.manage {
  display: flex;
  flex-shrink: 0;
}

.reach {
  opacity: 0.4;
}

.manage {
  display: none;
}

.person:hover .reach {
  opacity: 1;
}

.person:hover .manage,
.manage:focus-within {
  display: flex;
}
</style>
