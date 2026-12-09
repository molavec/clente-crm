import { GITHUB_URL } from './app/utils/site'

export default defineAppConfig({
  docus: {
    locale: 'es',
  },
  seo: {
    title: 'Clente CRM',
    titleTemplate: '%s · Clente CRM',
    description: 'El CRM Open Source hecho con Nuxt.',
  },
  header: {
    title: 'Clente CRM',
  },
  github: {
    owner: 'molavec',
    name: 'clente-crm',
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
