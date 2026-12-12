import { defineCollection, defineContentConfig, z } from '@nuxt/content'

// Docus define las colecciones `landing` (content/index.md) y `docs` (content/docs/**: una pestaña por carpeta de primer nivel).
// Aquí solo se agrega el blog.
export default defineContentConfig({
  collections: {
    blog: defineCollection({
      type: 'page',
      source: 'blog/*.md',
      schema: z.object({
        date: z.string(),
        image: z.string().optional(),
        authors: z.array(z.object({
          name: z.string(),
          avatar: z.object({ src: z.string() }).optional(),
        })).optional(),
        tags: z.array(z.string()).optional(),
      }),
    }),
  },
})
