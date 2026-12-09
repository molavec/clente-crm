<script setup lang="ts">
// #############
// Props & emits
// #############
const props = withDefaults(defineProps<{ url?: string, glow?: boolean }>(), {
  url: 'clente-crm.local/deals',
  glow: true,
})
</script>

<template>
  <div class="frame-wrap" :class="{ glow: props.glow }">
    <div class="frame crm">
      <div class="bar">
        <span class="dots"><i /><i /><i /></span>
        <span class="url">{{ props.url }}</span>
      </div>
      <div class="screen">
        <slot />
      </div>
    </div>
  </div>
</template>

<style scoped>
.frame-wrap {
  position: relative;
}

.frame-wrap.glow::before {
  content: '';
  position: absolute;
  inset: -8% -4%;
  z-index: -1;
  background: radial-gradient(closest-side, color-mix(in oklab, var(--color-brand-500) 30%, transparent), transparent);
  filter: blur(40px);
}

.frame {
  overflow: hidden;
  border: 1px solid color-mix(in oklab, #ffffff 12%, transparent);
  border-radius: 0.875rem;
  background: var(--crm-base-200);
  box-shadow: 0 30px 80px -20px rgb(0 0 0 / 0.6);
}

.bar {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.6rem 0.9rem;
  border-bottom: 1px solid var(--crm-base-300);
  background: var(--crm-base-100);
}

.dots {
  display: flex;
  gap: 0.35rem;
}

.dots i {
  width: 0.65rem;
  height: 0.65rem;
  border-radius: 9999px;
  background: var(--crm-base-300);
}

.dots i:first-child {
  background: #f87171;
}

.dots i:nth-child(2) {
  background: #fbbf24;
}

.dots i:last-child {
  background: #00dc82;
}

.url {
  flex: 1;
  max-width: 22rem;
  margin: 0 auto;
  padding: 0.2rem 0.75rem;
  border-radius: 9999px;
  background: var(--crm-base-200);
  color: var(--crm-muted);
  font-size: 0.75rem;
  text-align: center;
}

.screen {
  overflow-x: auto;
}
</style>
