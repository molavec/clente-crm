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
  },
  site: {
    name: 'clentecrm',
    url: process.env.NUXT_SITE_URL || 'https://molavec.github.io/clente-crm',
  },
  // Con ruta base (/clente-crm/) robots.txt no aplica: debe vivir en la raíz del dominio.
  robots: {
    robotsTxt: !process.env.NUXT_APP_BASE_URL || process.env.NUXT_APP_BASE_URL === '/',
  },
  nitro: {
    preset: 'github_pages',
  },
})
