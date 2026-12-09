<script setup lang="ts">
// #############
// Carga de datos
// #############
const { data: posts } = await useAsyncData('blog-posts', () =>
  queryCollection('blog').order('date', 'DESC').all(),
)

// #############
// Ciclo de vida
// #############
useSeoMeta({
  title: 'Blog',
  description: 'Novedades, guías y casos de uso de Clente CRM.',
})
</script>

<template>
  <UContainer>
    <UPageHeader
      title="Blog"
      description="Novedades, guías y casos de uso de Clente CRM."
    />
    <UPageBody>
      <UBlogPosts>
        <UBlogPost
          v-for="post in posts"
          :key="post.path"
          :to="post.path"
          :title="post.title"
          :description="post.description"
          :image="post.image"
          :date="new Date(post.date).toLocaleDateString('es', { dateStyle: 'long', timeZone: 'UTC' })"
          :authors="post.authors"
          :badge="post.tags?.[0]"
        />
      </UBlogPosts>
    </UPageBody>
  </UContainer>
</template>
