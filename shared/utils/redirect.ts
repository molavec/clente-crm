/**
 * Ruta interna a la que volver tras el login ('/deals?view=…'). Cualquier otra cosa
 * (URL externa, '//host', vacío) vuelve al inicio: evita redirecciones abiertas.
 */
export const safeRedirectPath = (value: unknown) =>
  typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\') ? value : '/'
