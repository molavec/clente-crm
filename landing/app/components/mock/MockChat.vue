<script setup lang="ts">
// #############
// Imports
// #############
import type { MockDeal } from '~/utils/mock-data'

// #############
// Constantes
// #############
const NEW_DEAL: MockDeal = {
  id: 99, title: 'Demo Andes Logística', company: 'Andes Logística', contact: 'Valentina Rojas',
  owner: 'IA', value: 5000, close: '15 ene', stageId: 'new', probability: 10,
}

// #############
// Props & emits
// #############
const props = defineProps<{ play: boolean }>()

// #############
// Estado reactivo
// #############
const step = ref(0)

// #############
// Watchers
// #############
// Reproduce la conversación una vez, cuando la sección entra en pantalla
watch(() => props.play, (play) => {
  if (!play || step.value) return
  ;[1, 2, 3, 4].forEach((n) => setTimeout(() => (step.value = n), n * 700))
}, { immediate: true })
</script>

<template>
  <div class="chat crm">
    <TransitionGroup name="msg" tag="div" class="msgs">
      <p v-if="step >= 1" key="u" class="msg user">
        Crea un deal para Andes Logística por 5.000 USD y anota que quieren demo el jueves.
      </p>
      <div v-if="step >= 2" key="t1" class="tool">
        <UIcon name="i-lucide-wrench" /> <code>create-lead</code> <span class="ok">✓</span>
      </div>
      <div v-if="step >= 3" key="t2" class="tool">
        <UIcon name="i-lucide-wrench" /> <code>add-note</code> <span class="ok">✓</span>
      </div>
      <div v-if="step >= 4" key="a" class="msg agent">
        <p>Listo. Creé el deal en <strong>Nuevo Lead</strong> (10%) y dejé la nota.</p>
        <MockDealCard :deal="NEW_DEAL" class="mt" />
      </div>
    </TransitionGroup>
    <div class="input">
      <span>Pregúntale algo a tu CRM…</span>
      <UIcon name="i-lucide-arrow-up" class="send" />
    </div>
  </div>
</template>

<style scoped>
.chat {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 1rem;
  min-height: 24rem;
  padding: 1rem;
  border: 1px solid color-mix(in oklab, #ffffff 12%, transparent);
  border-radius: 0.875rem;
  background: var(--crm-base-200);
  box-shadow: 0 30px 80px -20px rgb(0 0 0 / 0.6);
}

.msgs {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.msg {
  max-width: 85%;
  padding: 0.65rem 0.85rem;
  border-radius: 1rem;
  font-size: 0.85rem;
}

.user {
  align-self: flex-end;
  border-bottom-right-radius: 0.25rem;
  background: var(--crm-primary);
  color: var(--crm-base-200);
}

.agent {
  border-bottom-left-radius: 0.25rem;
  background: var(--crm-base-100);
}

.mt {
  margin-top: 0.6rem;
}

.tool {
  display: inline-flex;
  align-self: flex-start;
  align-items: center;
  gap: 0.4rem;
  padding: 0.25rem 0.65rem;
  border: 1px dashed var(--crm-base-300);
  border-radius: 9999px;
  font-size: 0.72rem;
  opacity: 0.85;
}

.ok {
  color: var(--crm-primary);
}

.input {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.6rem 0.8rem;
  border: 1px solid var(--crm-base-300);
  border-radius: 9999px;
  font-size: 0.8rem;
  opacity: 0.6;
}

.send {
  color: var(--crm-primary);
}

.msg-enter-active {
  transition: opacity 350ms ease, transform 350ms ease;
}

.msg-enter-from {
  opacity: 0;
  transform: translateY(0.5rem);
}
</style>
