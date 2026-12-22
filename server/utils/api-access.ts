/**
 * Rutas de la API que solo aceptan sesión de navegador (cookie), nunca un Bearer (clave personal o token).
 * Son las que gestionan el acceso mismo o la administración: si una clave filtrada pudiera usarlas, el
 * atacante crearía otras claves o cambiaría la contraseña y mantendría el acceso aunque se revoque la original.
 * Es una constante a propósito (no una variable de entorno): es una decisión de seguridad del código y
 * una ruta sensible nueva se agrega aquí en el mismo cambio que la crea.
 */
export const SESSION_ONLY_API = [
  '/api/me/connections', // crear y revocar claves
  '/api/me/password',
  '/api/settings', // ajustes globales de la organización
  '/api/oauth/authorize', // consentimiento: necesita una persona delante
]

/** ¿La ruta exige sesión de navegador? Compara por segmentos: "/api/settings" no cubre "/api/settings-x". */
export const isSessionOnlyPath = (path: string) => {
  const clean = path.split('?')[0] ?? ''
  return SESSION_ONLY_API.some((prefix) => clean === prefix || clean.startsWith(`${prefix}/`))
}
