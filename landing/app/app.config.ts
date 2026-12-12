import { GITHUB_URL } from './utils/site'

export default defineAppConfig({
  navigation: {
    // Pestañas superiores: una por carpeta de primer nivel en content/docs/
    sub: 'header',
  },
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
