<script setup lang="ts">
// #############
// Constantes
// #############
const TOOLS = [
  { name: 'create-lead', text: 'Crea deals con contacto y empresa' },
  { name: 'companies-search', text: 'Busca empresas y sus contactos' },
  { name: 'add-note', text: 'Deja notas de seguimiento' },
  { name: 'get-notes', text: 'Lee el historial' },
]
</script>

<template>
  <LandingSection
    id="ia"
    headline="Agentes IA"
    title="Tu asistente de IA también sabe usarlo."
    description="Servidor MCP incluido. Pídele a Claude (o a tu agente favorito) que cree un deal o deje una nota, y aparece en tu tablero."
  >
    <div class="grid items-center gap-10 lg:grid-cols-2">
      <LandingReveal v-slot="{ visible }">
        <MockChat :play="visible" />
      </LandingReveal>
      <LandingReveal>
        <ul class="space-y-4">
          <li v-for="tool in TOOLS" :key="tool.name" class="flex items-start gap-3">
            <UIcon name="i-lucide-wrench" class="mt-1 size-5 text-primary" />
            <div>
              <code class="font-semibold text-highlighted">{{ tool.name }}</code>
              <p class="text-muted">{{ tool.text }}</p>
            </div>
          </li>
        </ul>
        <UButton
          to="/docs/agentes-ia/conectar-un-agente"
          class="mt-8"
          variant="subtle"
          trailing-icon="i-lucide-arrow-right"
          label="Conectar un agente"
        />
      </LandingReveal>
    </div>
  </LandingSection>
</template>
