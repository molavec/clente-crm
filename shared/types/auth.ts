// Tipos del login compartidos entre frontend y servidor.

/** Qué ofrece la pantalla de login (GET /api/auth/options). */
export interface AuthOptions {
  /** Botón "Continuar con Google" (credenciales configuradas). */
  google: boolean
  /** Registro con email (hay dominios o emails permitidos). */
  signup: boolean
}

