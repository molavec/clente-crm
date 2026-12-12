// Sitio público (landing, documentación y blog) publicado en GitHub Pages.
export default defineNuxtConfig({
  extends: ['docus'],
  css: ['~/assets/css/main.css'],
  // Oscuro por defecto (toque Nuxt); el visitante puede cambiarlo
  colorMode: {
    preference: 'dark',
  },
  app: {
    // En GitHub Pages de repositorio el sitio vive bajo /<repo>/.
    baseURL: process.env.NUXT_APP_BASE_URL || '/',
    head: {
      // Docus enlaza /favicon.ico sin la ruta base: este (SVG) va con ella
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: `${process.env.NUXT_APP_BASE_URL || '/'}clente-logo.svg` },
        { rel: 'icon', type: 'image/png', sizes: '512x512', href: `${process.env.NUXT_APP_BASE_URL || '/'}clente-logo-512.png` },
        { rel: 'apple-touch-icon', href: `${process.env.NUXT_APP_BASE_URL || '/'}clente-logo-256.png` },
      ],
    },
  },
  site: {
    name: 'clentecrm',
    url: process.env.NUXT_SITE_URL || 'https://molavec.github.io/clente-crm',
  },
  // Con ruta base (/clente-crm/) robots.txt no aplica: debe vivir en la raíz del dominio.
  robots: {
    robotsTxt: !process.env.NUXT_APP_BASE_URL || process.env.NUXT_APP_BASE_URL === '/',
  },
  // Páginas movidas: conserva los enlaces viejos
  routeRules: {
    '/docs/despliegue/servidor/vercel-supabase': { redirect: `${(process.env.NUXT_APP_BASE_URL || '/').replace(/\/$/, '')}/docs/despliegue/servidor/vercel` },
    '/docs/despliegue/servidor/migraciones': { redirect: `${(process.env.NUXT_APP_BASE_URL || '/').replace(/\/$/, '')}/docs/despliegue/base-de-datos/migraciones` },
  },
  nitro: {
    preset: 'github_pages',
  },
})
