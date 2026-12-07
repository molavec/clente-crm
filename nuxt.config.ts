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
  runtimeConfig: {
    // Se sobrescriben con NUXT_DATABASE_URL / NUXT_MCP_API_KEY en producción
    databaseUrl: process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/mini_crm',
    mcpApiKey: process.env.MCP_API_KEY || 'dev-secret-key',
    // Usuario actual mientras no haya login (ver server/utils/users.ts)
    defaultUserEmail: process.env.DEFAULT_USER_EMAIL || 'demo@mini-crm.local',
  },
  mcp: {
    name: 'mini-crm-mcp',
    version: '0.1.0',
    description: 'Mini CRM: pipeline Kanban de oportunidades, contactos y empresas',
    instructions: 'Lee el recurso de etapas del pipeline para obtener los stageId antes de crear o mover deals. Usa companies-search para reutilizar contactos existentes (contactId) en lugar de duplicarlos. Usa add-note para dejar notas de seguimiento en un deal, contacto o empresa, y get-notes para leerlas (las de un contacto incluyen las de sus deals).',
  },
})
