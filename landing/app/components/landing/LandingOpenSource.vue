<script setup lang="ts">

// #############
// Constantes
// #############
const PROMISES = [
  { icon: 'i-lucide-infinity', title: 'Gratis para siempre', text: 'Sin usuarios limitados, sin funciones bloqueadas, sin "plan Enterprise".' },
  { icon: 'i-lucide-server', title: 'Tus datos, tu servidor', text: 'Lo alojas donde quieras. Tu PostgreSQL, tus reglas.' },
  { icon: 'i-lucide-users', title: 'Hecho por la comunidad', text: '¿Te falta algo? Abre un issue, manda un PR o haz un fork.' },
]
</script>

<template>
  <LandingSection
    id="open-source"
    headline="Open Source"
    title="Libre. De verdad."
    description="Clente CRM es Open Source con licencia AGPLv3. Úsalo en tu negocio, modifícalo, alójalo donde quieras: si lo ofreces como servicio con cambios, compártelos con la comunidad. Cualquier negocio, de cualquier tamaño, merece un buen CRM."
  >
    <div class="grid gap-6 md:grid-cols-3">
      <LandingReveal v-for="p in PROMISES" :key="p.title">
        <UPageCard :icon="p.icon" :title="p.title" :description="p.text" variant="subtle" class="h-full" />
      </LandingReveal>
    </div>
    <div class="mt-10 flex flex-wrap justify-center gap-3">
      <UButton
        :to="GITHUB_URL"
        target="_blank"
        size="lg"
        icon="i-simple-icons-github"
        label="Dale una estrella en GitHub"
      />
      <UButton
        to="/docs/primeros-pasos/instalacion"
        size="lg"
        color="neutral"
        variant="outline"
        trailing-icon="i-lucide-arrow-right"
        label="Instalar en 5 minutos"
      />
    </div>
  </LandingSection>
</template>
