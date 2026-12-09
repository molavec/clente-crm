<script setup lang="ts">
// #############
// Imports
// #############
import { MOCK_DEALS } from '~/utils/mock-data'

// #############
// Constantes
// #############
// Cada línea del fragmento resalta la parte de la tarjeta que dibuja
const LINES: { html: string, part: string | null }[] = [
  { html: '<span class="t">&lt;div</span> <span class="a">class</span>=<span class="s">"deal-card"</span><span class="t">&gt;</span>', part: 'card' },
  { html: '  <span class="t">&lt;h3&gt;</span>{{ deal.title }}<span class="t">&lt;/h3&gt;</span>', part: 'title' },
  { html: '  <span class="t">&lt;span</span> <span class="a">class</span>=<span class="s">"owner"</span><span class="t">&gt;</span>{{ deal.owner }}<span class="t">&lt;/span&gt;</span>', part: 'owner' },
  { html: '  <span class="t">&lt;p&gt;</span>{{ deal.company }}<span class="t">&lt;/p&gt;</span>', part: 'company' },
  { html: '  <span class="t">&lt;footer&gt;</span>', part: null },
  { html: '    <span class="t">&lt;b&gt;</span>{{ formatMoney(deal.value) }}<span class="t">&lt;/b&gt;</span>', part: 'value' },
  { html: '    <span class="t">&lt;small&gt;</span>Cierre {{ deal.close }}<span class="t">&lt;/small&gt;</span>', part: 'close' },
  { html: '  <span class="t">&lt;/footer&gt;</span>', part: null },
  { html: '<span class="t">&lt;/div&gt;</span>', part: 'card' },
]

// #############
// Estado reactivo
// #############
const hovered = ref<string | null>(null)
const deal = ref({ ...MOCK_DEALS[5]! })
</script>

<template>
  <LandingSection
    headline="La idea"
    title="Con Vue, construir componentes increíbles es ridículamente simple."
    description="Un ref, un computed, un par de líneas de plantilla… y tienes una tarjeta que se mueve, se actualiza y recalcula tu pipeline al instante. Nuxt pone el resto: servidor, API y rutas en un solo proyecto. daisyUI le da el estilo."
  >
    <LandingReveal>
      <div class="grid items-center gap-10 lg:grid-cols-2">
        <div class="code" @mouseleave="hovered = null">
          <p class="file"><UIcon name="i-simple-icons-vuedotjs" class="text-[#42b883]" /> DealCard.vue</p>
          <pre><code><span
            v-for="(line, i) in LINES"
            :key="i"
            class="line"
            :class="{ on: line.part && line.part === hovered }"
            @mouseenter="hovered = line.part"
            v-html="line.html + '\n'"
          /></code></pre>
        </div>
        <div class="flex flex-col items-center gap-6">
          <div class="crm card-stage">
            <MockDealCard :deal="deal" :highlight="hovered" class="w-72" />
          </div>
          <div class="flex items-center gap-3 text-sm text-muted">
            <span>Monto:</span>
            <UButton size="xs" color="neutral" variant="outline" icon="i-lucide-minus" @click="deal.value = Math.max(0, deal.value - 1000)" />
            <span class="font-semibold text-highlighted tabular-nums w-20 text-center">{{ formatMoney(deal.value) }}</span>
            <UButton size="xs" color="neutral" variant="outline" icon="i-lucide-plus" @click="deal.value += 1000" />
          </div>
          <p class="text-sm text-dimmed">Pasa el ratón por el código. Cambia el monto. Eso es reactividad.</p>
        </div>
      </div>
    </LandingReveal>
  </LandingSection>
</template>

<style scoped>
.code {
  overflow: hidden;
  border: 1px solid var(--ui-border);
  border-radius: 0.875rem;
  background: #020420;
  color: #e2e8f0;
  font-size: 0.85rem;
}

.file {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.6rem 1rem;
  border-bottom: 1px solid #1c2442;
  color: #94a3b8;
  font-size: 0.75rem;
}

pre {
  overflow-x: auto;
  padding: 1rem 0;
}

.line {
  display: block;
  padding: 0 1rem;
  border-left: 2px solid transparent;
  cursor: default;
  transition: background 120ms ease;
}

.line.on {
  border-left-color: #00dc82;
  background: color-mix(in oklab, #00dc82 12%, transparent);
}

.line :deep(.t) {
  color: #00dc82;
}

.line :deep(.a) {
  color: #93c5fd;
}

.line :deep(.s) {
  color: #fcd34d;
}

.card-stage {
  padding: 2rem;
  border-radius: 1rem;
  background: radial-gradient(closest-side, color-mix(in oklab, #00dc82 20%, transparent), transparent), #020420;
}
</style>
