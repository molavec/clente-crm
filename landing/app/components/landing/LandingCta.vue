<template>
  <section class="pb-24">
    <UContainer>
      <LandingReveal>
        <UPageCTA
          title="Tu próximo cliente no debería costarte una licencia."
          description="Instálalo hoy, gratis y para siempre."
          variant="subtle"
          class="cta"
          :links="[
            { label: 'Empezar ahora', to: '/docs/primeros-pasos/instalacion', size: 'xl', trailingIcon: 'i-lucide-arrow-right' },
          ]"
        />
      </LandingReveal>
    </UContainer>
  </section>
</template>

<style scoped>
.cta {
  background: radial-gradient(40rem 14rem at 100% 0%, color-mix(in oklab, var(--ui-primary) 22%, transparent), transparent 70%), var(--ui-bg-elevated);
}
</style>
