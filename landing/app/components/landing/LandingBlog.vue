<script setup lang="ts">
// #############
// Carga de datos
// #############
const { data: posts } = await useAsyncData('landing-posts', () =>
  queryCollection('blog').order('date', 'DESC').limit(2).all(),
)
</script>

<template>
  <LandingSection headline="Blog" title="Lo último del blog.">
    <UBlogPosts class="lg:grid-cols-2">
      <UBlogPost
        v-for="post in posts"
        :key="post.path"
        :to="post.path"
        :title="post.title"
        :description="post.description"
        :date="new Date(post.date).toLocaleDateString('es', { dateStyle: 'long', timeZone: 'UTC' })"
        :badge="post.tags?.[0]"
        variant="subtle"
      />
    </UBlogPosts>
    <div class="mt-8 text-center">
      <UButton to="/blog" variant="link" trailing-icon="i-lucide-arrow-right" label="Ver todos los posts" />
    </div>
  </LandingSection>
</template>
