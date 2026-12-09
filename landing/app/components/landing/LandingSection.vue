<script setup lang="ts">
// #############
// Props & emits
// #############
const props = defineProps<{ headline?: string, title: string, description?: string, id?: string }>()
</script>

<template>
  <section :id="props.id" class="py-20 sm:py-28">
    <UContainer>
      <LandingReveal>
        <div class="mx-auto max-w-3xl text-center mb-12">
          <p v-if="props.headline" class="mb-3 text-sm font-semibold tracking-wide uppercase text-primary">
            {{ props.headline }}
          </p>
          <h2 class="text-3xl sm:text-5xl font-bold tracking-tight text-highlighted text-balance">
            {{ props.title }}
          </h2>
          <p v-if="props.description" class="mt-5 text-lg text-muted text-balance">
            {{ props.description }}
          </p>
        </div>
      </LandingReveal>
      <slot />
    </UContainer>
  </section>
</template>
