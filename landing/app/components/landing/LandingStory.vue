<script setup lang="ts">
// #############
// Constantes
// #############
const PAINS = [
  { icon: 'i-lucide-receipt', title: '$ por usuario, por mes', text: 'Cada vendedor nuevo es una factura nueva. Crecer no debería castigarte.' },
  { icon: 'i-lucide-table-2', title: 'Plantillas grises', text: 'Las opciones gratuitas parecen hojas de cálculo de 2009. Nadie quiere abrirlas.' },
  { icon: 'i-lucide-cloud-off', title: 'Tus datos, su nube', text: 'Tu cartera de clientes vive en un servidor que no controlas.' },
]
</script>

<template>
  <LandingSection
    headline="La historia"
    title="Los CRM con buen UX tienen precio de lujo."
    description="Probé de todo. Los gratuitos eran torpes; los bonitos cobraban por cada persona del equipo. Y en medio, mi negocio, que solo necesitaba saber a quién llamar hoy."
  >
    <div class="grid gap-6 md:grid-cols-3">
      <LandingReveal v-for="pain in PAINS" :key="pain.title">
        <UPageCard :icon="pain.icon" :title="pain.title" :description="pain.text" variant="subtle" class="h-full" />
      </LandingReveal>
    </div>
    <LandingReveal>
      <p class="mx-auto mt-14 max-w-3xl text-center text-2xl sm:text-3xl font-semibold text-highlighted text-balance">
        Un CRM no es un lujo: es la columna vertebral de cualquier negocio.
        <span class="text-primary">Debería ser de todos.</span>
      </p>
    </LandingReveal>
  </LandingSection>
</template>
