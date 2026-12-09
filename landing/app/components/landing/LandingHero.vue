<template>
  <section class="hero relative overflow-hidden pt-20 sm:pt-28 pb-16">
    <div class="grid-bg" aria-hidden="true" />
    <UContainer class="relative text-center">
      <UBadge
        label="Open Source · AGPLv3"
        icon="i-lucide-heart"
        variant="subtle"
        size="lg"
        class="rounded-full mb-6"
      />
      <h1 class="mx-auto max-w-4xl text-5xl sm:text-7xl font-bold tracking-tight text-highlighted text-balance">
        Me cansé de pagar por un CRM.
        <span class="text-primary">Así que hice uno.</span>
      </h1>
      <p class="mx-auto mt-6 max-w-2xl text-lg sm:text-xl text-muted text-balance">
        Clente CRM es un CRM libre, rápido y bonito para gestionar tus deals, contactos y organizaciones.
        Sin licencias por usuario. Sin letra chica. <strong class="text-highlighted">Tuyo.</strong>
      </p>
      <div class="mt-9 flex flex-wrap justify-center gap-3">
        <UButton
          to="/docs/primeros-pasos/instalacion"
          size="xl"
          trailing-icon="i-lucide-arrow-right"
          label="Empezar gratis"
        />
        <UButton
          :to="GITHUB_URL"
          target="_blank"
          size="xl"
          color="neutral"
          variant="outline"
          icon="i-simple-icons-github"
          label="Ver en GitHub"
        />
      </div>
    </UContainer>
    <UContainer class="relative mt-16">
      <LandingReveal>
        <MockBoard />
        <p class="mt-5 text-center text-sm text-dimmed">
          <UIcon name="i-lucide-mouse-pointer-2" class="align-middle text-primary" />
          Psst: arrastra una tarjeta a otra etapa. Es Vue de verdad.
        </p>
      </LandingReveal>
    </UContainer>
  </section>
</template>

<style scoped>
.grid-bg {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to right, color-mix(in oklab, var(--ui-primary) 8%, transparent) 1px, transparent 1px),
    linear-gradient(to bottom, color-mix(in oklab, var(--ui-primary) 8%, transparent) 1px, transparent 1px);
  background-size: 3.5rem 3.5rem;
  mask-image: radial-gradient(ellipse 70% 60% at 50% 0%, #000 40%, transparent 100%);
}

.hero::before {
  content: '';
  position: absolute;
  top: -12rem;
  left: 50%;
  width: 60rem;
  height: 30rem;
  transform: translateX(-50%);
  background: radial-gradient(closest-side, color-mix(in oklab, var(--ui-primary) 28%, transparent), transparent);
  filter: blur(30px);
}
</style>
