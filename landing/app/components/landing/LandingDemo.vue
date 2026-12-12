<template>
  <LandingSection
    id="demo"
    headline="Demo en vivo"
    title="No me creas. Pruébalo."
    description="Entra, arrastra deals, crea contactos y rompe lo que quieras. Sin registro ni instalación: los datos son ficticios y se reinician cada día."
  >
    <LandingReveal>
      <div class="flex justify-center">
        <UButton
          :to="DEMO_URL"
          target="_blank"
          size="xl"
          trailing-icon="i-lucide-external-link"
          label="Abrir la demo"
        />
      </div>
      <p class="mt-4 text-center text-sm text-dimmed">
        Es pública: no escribas datos reales.
      </p>
    </LandingReveal>
  </LandingSection>
</template>
