<script setup lang="ts">
/** Pantallas sin sesión (login, registro, consentimiento OAuth): una tarjeta centrada, sin sidebar. */

// #############
// Composables
// #############
const { sourceUrl } = useRuntimeConfig().public
</script>

<template>
  <div class="auth-layout bg-base-200">
    <main class="auth-main">
      <p class="brand">
        <span class="brand-mark">N</span>
        Clente <span class="text-primary">CRM</span>
      </p>
      <div class="card bg-base-100 shadow-sm w-full">
        <div class="card-body gap-4">
          <slot />
        </div>
      </div>
    </main>
    <AppToaster />
    <footer class="auth-footer">
      <a :href="sourceUrl" class="link link-hover" target="_blank" rel="noopener">Código fuente · AGPLv3</a>
    </footer>
  </div>
</template>

<style scoped>
.auth-layout {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
}

.auth-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1.5rem;
  width: 100%;
  max-width: 26rem;
  margin: 0 auto;
  padding: 2rem 1rem;
}

.brand {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  font-size: 1.375rem;
  font-weight: 700;
}

.brand-mark {
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: var(--radius-field);
  background: var(--color-primary);
  color: var(--color-primary-content);
  font-size: 1.125rem;
}

.auth-footer {
  padding: 1rem;
  font-size: 0.75rem;
  text-align: center;
  opacity: 0.6;
}
</style>
