const GITHUB_URL = 'https://github.com/molavec/nuxt-crm'

export default defineAppConfig({
  docus: {
    locale: 'es',
  },
  seo: {
    title: 'Nuxt CRM',
    titleTemplate: '%s · nuxtcrm',
    description: 'Un CRM simple y autoalojado, hecho con Nuxt.',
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
  socials: {
    github: GITHUB_URL,
  },
  ui: {
    colors: {
      primary: 'brand',
      neutral: 'slate',
    },
  },
})
