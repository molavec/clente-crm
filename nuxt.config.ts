import tailwindcss from '@tailwindcss/vite'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@nuxtjs/mcp-toolkit'],
  css: ['~/assets/css/main.css'],
  routeRules: {
    '/': { redirect: '/deals' },
  },
  vite: {
    plugins: [tailwindcss()],
  },
  vue: {
    compilerOptions: {
      // Web components del calendario Cally (app/plugins/cally.client.ts)
      isCustomElement: (tag) => tag.startsWith('calendar-'),
    },
  },
  runtimeConfig: {
    // Se sobrescriben con NUXT_DATABASE_URL / NUXT_MCP_API_KEY en producción
    databaseUrl: process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/nuxtcrm',
    mcpApiKey: process.env.MCP_API_KEY || 'dev-secret-key',
    // Usuario actual mientras no haya login (ver server/utils/users.ts)
    defaultUserEmail: process.env.DEFAULT_USER_EMAIL || 'demo@nuxtcrm.local',
    public: {
      // Enlace "Código fuente" (AGPLv3, sección 13). Si modificas la app y la ofreces a
      // terceros, apunta NUXT_PUBLIC_SOURCE_URL a tu propio repositorio.
      sourceUrl: 'https://github.com/molavec/nuxt-crm',
    },
  },
  mcp: {
    name: 'nuxtcrm-mcp',
    version: '0.1.0',
    description: 'nuxtcrm: pipeline Kanban de oportunidades, contactos y empresas',
    instructions: 'Lee el recurso de etapas del pipeline para obtener los stageId antes de crear o mover deals. Usa companies-search para reutilizar contactos existentes (contactId) en lugar de duplicarlos. Usa add-note para dejar notas de seguimiento en un deal, contacto o empresa, y get-notes para leerlas (las de un contacto incluyen las de sus deals).',
  },
})
