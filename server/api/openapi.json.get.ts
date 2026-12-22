// Especificación OpenAPI de la API REST. Pública (PUBLIC_API en server/middleware/auth.ts): solo describe, no expone datos.
export default defineEventHandler((event) => buildOpenApiSpec(getPublicOrigin(event)))
