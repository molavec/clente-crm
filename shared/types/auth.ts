// Tipos del login compartidos entre frontend y servidor.

/** Qué ofrece la pantalla de login (GET /api/auth/options). */
export interface AuthOptions {
  /** Botón "Continuar con Google" (credenciales configuradas). */
  google: boolean
  /** Registro con email (hay dominios o emails permitidos). */
  signup: boolean
}

/** Conexión de un cliente MCP: autorizada por OAuth o clave API personal. */
export interface ApiConnection {
  id: string
  /** OAuth: nombre de la aplicación; clave: el que le dio el usuario. */
  name: string
  kind: 'oauth' | 'key'
  /** Para qué sirve: "mcp" (agentes IA) y/o "api" (API REST). */
  scopes: string[]
  /** Inicio del token para reconocerlo ("nxc_key_1a2b"). */
  tokenPrefix: string
  createdAt: string
  lastUsedAt: string | null
  /** Hasta cuándo vale (OAuth: mientras se pueda renovar); null = no vence. */
  expiresAt: string | null
}
