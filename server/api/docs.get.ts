// Visor de la API (Scalar). Pública (PUBLIC_API en server/middleware/auth.ts).
export default defineEventHandler((event) => {
  setResponseHeader(event, 'content-type', 'text/html; charset=utf-8')
  return apiDocsHtml()
})
