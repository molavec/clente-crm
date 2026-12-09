<script setup lang="ts">
// #############
// Imports
// #############
import { MOCK_CONTACTS, MOCK_STAGES } from '~/utils/mock-data'

// #############
// Estado reactivo
// #############
const selectedId = ref(MOCK_CONTACTS[0]!.id)

// #############
// Computed
// #############
const contact = computed(() => MOCK_CONTACTS.find((c) => c.id === selectedId.value)!)

// #############
// Funciones
// #############
const stageName = (id: string) => MOCK_STAGES.find((s) => s.id === id)?.name ?? ''
</script>

<template>
  <MockFrame url="clente-crm.local/contacts">
    <div class="layout">
      <ul class="people">
        <li
          v-for="c in MOCK_CONTACTS"
          :key="c.id"
          :class="{ active: c.id === selectedId }"
          @click="selectedId = c.id"
        >
          <span class="avatar sm">{{ initials(c.name) }}</span>
          <span class="who">
            <strong>{{ c.name }}</strong>
            <small>{{ c.company }}</small>
          </span>
        </li>
      </ul>
      <Transition name="swap" mode="out-in">
        <article :key="contact.id" class="card">
          <header class="head">
            <span class="avatar">{{ initials(contact.name) }}</span>
            <div>
              <h3>{{ contact.name }}</h3>
              <p class="sub">{{ contact.role }} · <span class="link">{{ contact.company }}</span></p>
            </div>
          </header>
          <div class="chips">
            <span class="chip"><UIcon name="i-lucide-mail" /> {{ contact.email }}</span>
            <span class="chip"><UIcon name="i-lucide-phone" /> {{ contact.phone }}</span>
          </div>
          <section>
            <h4>Deals</h4>
            <ul class="deals">
              <li v-for="d in contact.deals" :key="d.title">
                <span>{{ d.title }}</span>
                <span class="badge" :style="{ background: stageColor(d.stageId) }">{{ stageName(d.stageId) }}</span>
              </li>
            </ul>
          </section>
          <section>
            <h4>Notas</h4>
            <ol class="timeline">
              <li v-for="n in contact.notes" :key="n.when">
                <small>{{ n.when }}</small>
                <p>{{ n.text }}</p>
              </li>
            </ol>
          </section>
        </article>
      </Transition>
    </div>
  </MockFrame>
</template>

<style scoped>
.layout {
  display: flex;
  gap: 1rem;
  min-width: 40rem;
  min-height: 24rem;
  padding: 1rem;
}

.people {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  width: 13rem;
  flex-shrink: 0;
}

.people li {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.5rem;
  border-radius: var(--crm-radius-field);
  cursor: pointer;
  transition: background 150ms ease;
}

.people li:hover {
  background: var(--crm-base-100);
}

.people li.active {
  background: color-mix(in oklab, var(--crm-primary) 14%, var(--crm-base-100));
}

.who {
  display: flex;
  flex-direction: column;
  min-width: 0;
  font-size: 0.78rem;
}

.who small {
  opacity: 0.6;
}

.avatar {
  display: grid;
  place-items: center;
  width: 3rem;
  height: 3rem;
  flex-shrink: 0;
  border-radius: 9999px;
  background: linear-gradient(135deg, var(--crm-primary), #0ea5e9);
  color: var(--crm-base-200);
  font-weight: 800;
}

.avatar.sm {
  width: 1.9rem;
  height: 1.9rem;
  font-size: 0.68rem;
}

.card {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.9rem;
  padding: 1rem;
  border: 1px solid var(--crm-base-300);
  border-radius: var(--crm-radius-box);
  background: var(--crm-glow);
}

.head {
  display: flex;
  align-items: center;
  gap: 0.8rem;
}

h3 {
  font-size: 1.1rem;
  font-weight: 700;
}

.sub {
  font-size: 0.78rem;
  opacity: 0.7;
}

.link {
  color: var(--crm-primary);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.2rem 0.6rem;
  border-radius: 9999px;
  background: var(--crm-base-300);
  font-size: 0.72rem;
}

h4 {
  margin-bottom: 0.35rem;
  font-size: 0.75rem;
  font-weight: 600;
  opacity: 0.7;
}

.deals li {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.4rem 0;
  border-bottom: 1px solid var(--crm-base-300);
  font-size: 0.8rem;
}

.badge {
  padding: 0.05rem 0.5rem;
  border-radius: 9999px;
  color: var(--crm-base-200);
  font-size: 0.66rem;
  font-weight: 600;
}

.timeline li {
  position: relative;
  padding: 0 0 0.6rem 1rem;
  border-left: 2px solid var(--crm-base-300);
  font-size: 0.78rem;
}

.timeline li::before {
  content: '';
  position: absolute;
  top: 0.25rem;
  left: -0.35rem;
  width: 0.6rem;
  height: 0.6rem;
  border-radius: 9999px;
  background: var(--crm-primary);
}

.timeline small {
  opacity: 0.6;
}

.swap-enter-active,
.swap-leave-active {
  transition: opacity 180ms ease, transform 180ms ease;
}

.swap-enter-from,
.swap-leave-to {
  opacity: 0;
  transform: translateX(0.5rem);
}
</style>
