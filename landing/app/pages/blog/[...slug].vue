<script setup lang="ts">
// #############
// Composables
// #############
const route = useRoute()

// #############
// Carga de datos
// #############
const [{ data: post }, { data: surround }] = await Promise.all([
  useAsyncData(`blog-${route.path}`, () => queryCollection('blog').path(route.path).first()),
  useAsyncData(`blog-${route.path}-surround`, () =>
    queryCollectionItemSurroundings('blog', route.path, { fields: ['description'] }).order('date', 'DESC'),
  ),
])

if (!post.value) {
  throw createError({ statusCode: 404, statusMessage: 'Post no encontrado', fatal: true })
}

// #############
// Ciclo de vida
// #############
useSeoMeta({
  title: post.value.title,
  description: post.value.description,
})
</script>

<template>
  <UContainer v-if="post">
    <UPageHeader
      :title="post.title"
      :description="post.description"
      headline="Blog"
    >
      <div class="flex items-center gap-3 mt-4 text-sm text-muted">
        <time :datetime="post.date">
          {{ new Date(post.date).toLocaleDateString('es', { dateStyle: 'long', timeZone: 'UTC' }) }}
        </time>
        <UBadge v-for="tag in post.tags" :key="tag" :label="tag" variant="subtle" />
      </div>
    </UPageHeader>
    <UPage>
      <UPageBody>
        <ContentRenderer :value="post" />
        <USeparator v-if="surround?.length" />
        <UContentSurround :surround="surround" />
      </UPageBody>
    </UPage>
  </UContainer>
</template>
