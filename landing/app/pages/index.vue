<script setup lang="ts">
// #############
// Ciclo de vida
// #############
useSeoMeta({
  title: 'Clente CRM · El CRM Open Source hecho con Nuxt',
  description: 'Un CRM libre, rápido y bonito para gestionar deals, contactos y organizaciones. Hecho con Vue, Nuxt, daisyUI, Drizzle y PostgreSQL.',
})
</script>

<template>
  <div>
    <LandingHero />
    <LandingStory />
    <LandingWhyVue />
    <LandingDeals />
    <LandingContacts />
    <LandingCompanies />
    <LandingDemo />
    <LandingMcp />
    <LandingPoweredBy />
    <LandingOpenSource />
    <LandingBlog />
    <LandingCta />
  </div>
</template>
