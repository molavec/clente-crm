import { GITHUB_URL } from './app/utils/site'

export default defineAppConfig({
  docus: {
    locale: 'es',
  },
  seo: {
    title: 'Nuxt CRM',
    titleTemplate: '%s · Nuxt CRM',
    description: 'El CRM Open Source hecho con Nuxt.',
  },
  header: {
    title: 'Nuxt CRM',
  },
  github: {
    owner: 'molavec',
    name: 'nuxt-crm',
    url: GITHUB_URL,
    branch: 'main',
    rootDir: 'landing',
  },
  ui: {
    colors: {
      primary: 'brand',
      neutral: 'slate',
    },
  },
})
