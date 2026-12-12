import tailwindcss from '@tailwindcss/vite'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@nuxtjs/mcp-toolkit', 'nuxt-auth-utils'],
  css: ['~/assets/css/main.css'],
  app: {
    head: {
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/clente-logo.svg' },
        { rel: 'icon', type: 'image/png', sizes: '512x512', href: '/clente-logo-512.png' },
        { rel: 'alternate icon', href: '/favicon.ico' },
        { rel: 'apple-touch-icon', href: '/clente-logo-256.png' },
      ],
    },
  },
  routeRules: {
    '/': { redirect: '/deals' },
  },
  vite: {
    plugins: [tailwindcss()],
  },
  nitro: {
    // useEvent() en las herramientas MCP: leen quién autorizó el token (getMcpUser)
    experimental: { asyncContext: true },
  },
  hooks: {
    // El toolkit responde 404 ("OAuth no configurado") en /.well-known/oauth-* y openid-configuration.
    // Se quitan: los metadatos reales están en server/routes/.well-known (login activo).
    'nitro:config'(config) {
      config.handlers = config.handlers?.filter((h) => !(h?.route?.includes('/.well-known/') && String(h.handler).includes('oauth-metadata')))
    },
    // Los demos de diseño y tutoriales (app/pages/demo) solo existen en desarrollo: no llegan a ningún despliegue
    'pages:extend'(pages) {
      if (process.env.NODE_ENV !== 'production') return
      const keep = pages.filter((page) => !page.path.startsWith('/demo'))
      pages.splice(0, pages.length, ...keep)
    },
  },
  vue: {
    compilerOptions: {
      // Web components del calendario Cally (app/plugins/cally.client.ts)
      isCustomElement: (tag) => tag.startsWith('calendar-'),
    },
  },
  runtimeConfig: {
    // Se sobrescriben con NUXT_DATABASE_URL / NUXT_MCP_API_KEY en producción
    databaseUrl: process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/clentecrm',
    mcpApiKey: process.env.MCP_API_KEY || 'dev-secret-key',
    // Usuario actual cuando el login está desactivado (ver server/utils/users.ts)
    defaultUserEmail: process.env.DEFAULT_USER_EMAIL || 'demo@clentecrm.local',
    // Arranque en Docker: migraciones y datos iniciales al iniciar (server/plugins/bootstrap.ts).
    // NUXT_AUTO_MIGRATE=true / NUXT_MIGRATIONS_DIR. En desarrollo: pnpm db:migrate y db:seed.
    autoMigrate: false,
    migrationsDir: 'server/database/migrations',
    // Conexión para serverless (una por instancia, sin prepared statements): NUXT_DB_SERVERLESS=true.
    // En Vercel se activa sola (server/utils/db.ts).
    dbServerless: false,
    // Demo pública (docs/demo-vercel.md): NUXT_DEMO_MODE=true desactiva /mcp y habilita
    // GET /api/demo/reset, protegido con CRON_SECRET o NUXT_CRON_SECRET (Vercel Cron lo envía como Bearer).
    demoMode: false,
    cronSecret: '',
    login: {
      // Quién puede registrarse (o entrar con Google): dominios '@empresa.cl' o emails, separados por coma.
      // NUXT_LOGIN_ALLOWED_EMAILS. Vacío: nadie se registra solo (los usuarios se crean con el seed).
      allowedEmails: '',
    },
    // Login con Google (nuxt-auth-utils): NUXT_OAUTH_GOOGLE_CLIENT_ID / NUXT_OAUTH_GOOGLE_CLIENT_SECRET
    oauth: {
      google: { clientId: '', clientSecret: '' },
    },
    public: {
      // Login: NUXT_PUBLIC_LOGIN_ENABLED=true. Sin él, la app es de un solo usuario (DEFAULT_USER_EMAIL).
      // (`auth` está tomado por nuxt-auth-utils)
      login: { enabled: false },
      // Banner "demo pública" (NUXT_PUBLIC_DEMO_MODE=true, junto con NUXT_DEMO_MODE)
      demoMode: false,
      // Enlace "Código fuente" (AGPLv3, sección 13). Si modificas la app y la ofreces a
      // terceros, apunta NUXT_PUBLIC_SOURCE_URL a tu propio repositorio.
      sourceUrl: 'https://github.com/molavec/clente-crm',
    },
  },
  mcp: {
    name: 'clentecrm-mcp',
    version: '0.1.0',
    description: 'clentecrm: pipeline Kanban de oportunidades, contactos y empresas',
    instructions: 'Lee el recurso de etapas del pipeline para obtener los stageId antes de crear o mover deals. Usa companies-search para reutilizar contactos existentes (contactId) en lugar de duplicarlos. Usa add-note para dejar notas de seguimiento en un deal, contacto o empresa, y get-notes para leerlas (las de un contacto incluyen las de sus deals).',
  },
})
