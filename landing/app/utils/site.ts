/** URL del repositorio (provisional: cámbiala aquí y se actualiza en todo el sitio). */
export const GITHUB_URL = 'https://github.com/molavec/clente-crm'

/** Demo pública: sin login, con datos ficticios que se reinician cada día (docs/demo-vercel.md). */
export const DEMO_URL = 'https://clente-crm.vercel.app/'

/** Páginas de la documentación enlazadas desde la landing (cambian si se reorganiza content/docs/). */
export const DOCS = {
  intro: '/docs/usuarios/primeros-pasos/introduccion',
  install: '/docs/despliegue/servidor/docker',
  license: '/docs/despliegue/primeros-pasos/licencia',
  mcp: '/docs/usuarios/agentes-ia/conectar-un-agente',
} as const
