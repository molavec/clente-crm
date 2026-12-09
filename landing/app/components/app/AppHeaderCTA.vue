<!--
  Buscador e icono de GitHub. El icono va aquí porque Docus solo lo muestra si detecta un
  remoto git, y el repo aún no lo tiene (la URL sale de utils/site.ts).
-->
<template>
  <UContentSearchButton class="hidden lg:inline-flex" />
  <UButton
    :to="GITHUB_URL"
    target="_blank"
    icon="i-simple-icons-github"
    aria-label="GitHub"
    color="neutral"
    variant="ghost"
  />
</template>
