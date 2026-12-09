# Autenticación: guía técnica

Cómo está construida la autenticación de clentecrm: el login web de personas y el acceso de agentes IA al servidor MCP. Este documento es para quien programa en el proyecto. La guía para quien instala y configura el servidor está en [configuracion.md](./configuracion.md).

## Resumen

- **El login es opcional.** Se enciende con `NUXT_PUBLIC_LOGIN_ENABLED=true`. Apagado, la app es de un solo usuario, el de `DEFAULT_USER_EMAIL`, y `/mcp` usa la clave fija `MCP_API_KEY`, como antes de la Fase 5.
- **Personas:** sesión en una cookie sellada ([nuxt-auth-utils](https://github.com/atinux/nuxt-auth-utils)). Se entra con email y contraseña, o con Google. No hay tabla de sesiones.
- **Agentes IA:** servidor OAuth 2.1 propio, pensado para la especificación de autorización de MCP: registro dinámico, PKCE S256, refresh tokens rotativos e indicador de recurso. Hay además claves API personales y la clave fija como cuenta de servicio.
- **Un solo punto resuelve al usuario:** `getCurrentUser(event)` en la API y `getMcpUser()` en las herramientas MCP. Nada más lee la sesión ni busca usuarios.

La solución parte de la de teamspaces (`~/git/teamspaces/app.teamspaces.online`), con estas diferencias:
- Tokens, códigos y secretos se guardan con hash.
- El código de autorización se canjea de forma atómica.
- Los secretos se comparan en tiempo constante.
- `redirect_uri` es obligatorio en el canje.
- Hay refresh tokens.
- Google se enlaza por el `sub` de la cuenta.
- Un usuario desactivado no entra ni usa sus tokens.
- `/mcp` solo acepta Bearer, nunca la cookie.

## Modos

| | Sin login (por defecto) | Con login |
| --- | --- | --- |
| Usuario de la API | `DEFAULT_USER_EMAIL` | El de la sesión |
| `/api/**` | Abierta | Pide sesión (401 sin ella) |
| Páginas | Todas visibles | Sin sesión van a `/login?redirect=…` |
| `/login`, `/signup` | Redirigen al inicio | Visibles |
| `/mcp` | Solo `MCP_API_KEY` | Tokens OAuth, claves personales y `MCP_API_KEY` (si está configurada) |
| Acciones MCP a nombre de | "Agente MCP" | La persona dueña del token ("Agente MCP" con la clave fija) |
| `/.well-known/oauth-*` y `/api/oauth/*` | 404 | Activos |

El modo se lee en tiempo de ejecución, sin recompilar: `isAuthEnabled()` en el servidor y `useRuntimeConfig().public.login.enabled` en el cliente. Se llama `login` y no `auth` porque nuxt-auth-utils ya usa `runtimeConfig.public.auth`.

## Archivos

| Archivo | Qué hace |
| --- | --- |
| `server/utils/users.ts` | `isAuthEnabled()`, `getCurrentUser(event)`, `getMcpUser()`, `getMcpAgentUser()`. Tipos de `event.context.currentUser` y `event.context.mcpUser`. |
| `server/utils/auth.service.ts` | Login de personas: lista de emails permitidos, email y contraseña, Google, `startSession`. |
| `server/utils/oauth.service.ts` | OAuth para MCP: clientes, códigos, tokens, `resolveBearer`, claves personales, metadatos, `hashToken`, `safeEqual`, `getPublicOrigin`. |
| `server/utils/validation.ts` | Esquemas zod: `loginSchema`, `signupSchema`, `oauth*Schema`, `apiKeyCreateSchema`. |
| `server/middleware/auth.ts` | Con login, exige sesión en `/api/**` salvo las rutas públicas. |
| `server/middleware/cors.ts` | CORS y preflight de `/mcp`, `/.well-known/oauth-*` y `/api/oauth/{register,token}`. |
| `server/mcp/index.ts` | Valida el Bearer de `/mcp` y pone `event.context.mcpUser`. |
| `server/api/auth/*` | `options.get`, `login.post`, `signup.post`. |
| `server/routes/auth/google.get.ts` | Ida y vuelta con Google (`defineOAuthGoogleEventHandler`). |
| `server/api/oauth/*` | `register.post`, `authorize.get`, `authorize.post`, `token.post`. |
| `server/routes/.well-known/*` | Metadatos RFC 8414 y RFC 9728, también con la ruta del recurso al final. |
| `server/api/me/connections/*` | Conexiones del usuario: listar, crear clave personal, revocar. |
| `app/middleware/auth.global.ts` | Redirige al login sin sesión. |
| `app/composables/useAuth.ts` | `useAuthOptions`, `useAuth` (login, signup, Google, logout). |
| `app/composables/useOAuth.ts` | `useOAuthRequest`, `useOAuth` (decisión), `useConnectionList`, `useConnections`. |
| `app/layouts/auth.vue` | Tarjeta centrada sin sidebar (login, registro, consentimiento). |
| `app/pages/login.vue`, `signup.vue` | Formularios y botón de Google. |
| `app/pages/oauth/authorize.vue` | Pantalla de consentimiento (el `authorization_endpoint`). |
| `app/components/settings/SettingsConnections.vue` | Configuración → Agentes IA (MCP): URL del servidor, conexiones y claves. |
| `app/components/app/AppSidebar.vue` | Menú **Cuenta** del riel (solo con login). |
| `shared/types/auth-session.d.ts` | Forma de la sesión (`User { id, name, email }`). |
| `shared/types/auth.ts` | `AuthOptions`, `ApiConnection`. |
| `shared/utils/redirect.ts` | `safeRedirectPath`: solo rutas internas, contra redirecciones abiertas. |

## Datos (migración `0016_auth`)

**`users`** (columnas nuevas):
- `password_hash`: scrypt (formato PHC de `@adonisjs/hash`). `null` si la persona no tiene contraseña.
- `google_sub`: el `sub` de Google, con índice único. Una cuenta de Google se enlaza a un solo usuario.
- `disabled_at`: no `null` = desactivado. No puede entrar, su sesión se corta en la petición siguiente y sus tokens dejan de valer.
- `last_login_at`.

**`oauth_clients`:** `client_id` público (`nxc_client_…`), `client_secret_hash` (`null` en clientes públicos), `client_name`, `redirect_uris` (jsonb) y `token_endpoint_auth_method` (`none`, `client_secret_post` o `client_secret_basic`).

**`oauth_codes`:** `code_hash`, cliente, usuario, `redirect_uri`, `code_challenge`, `scope`, `resource`, `expires_at` (10 min) y `used_at`. Son de un solo uso.

**`api_tokens`:** una fila por conexión, sea autorización OAuth o clave personal.
- `token_hash` y `token_prefix`, los primeros 12 caracteres, para reconocerlo en la lista.
- `refresh_token_hash`, `client_id` (`null` = clave personal) y `scope`.
- `expires_at` (`null` = no vence) y `refresh_expires_at`.
- `last_used_at` y `revoked_at`.

Las FK a `users` y `oauth_clients` borran en cascada: al borrar un usuario se van sus códigos y tokens.

Prefijos de los valores (también sirven para escáneres de secretos):

| Prefijo | Qué es | Vida |
| --- | --- | --- |
| `nxc_client_` | `client_id` | No vence |
| `nxc_secret_` | Secreto de cliente confidencial | No vence |
| `nxc_code_` | Código de autorización | 10 minutos, un solo uso |
| `nxc_at_` | Access token OAuth | 1 día |
| `nxc_rt_` | Refresh token | 90 días, rota en cada uso |
| `nxc_key_` | Clave personal | No vence (se revoca) |

Todos son 32 bytes aleatorios en base64url. En la base solo se guarda `sha256(valor)` en hexadecimal (`hashToken`). La sesión web dura 30 días (`SESSION_MAX_AGE` en `auth.service.ts`).

## Login web

### Usuario de cada petición

```ts
// server/utils/users.ts
export async function getCurrentUser(event: H3Event) {
  if (event.context.currentUser) return event.context.currentUser   // una vez por petición
  if (!isAuthEnabled()) { /* usuario por defecto */ }
  const session = await getUserSession(event)
  const user = session.user?.id ? await findActiveUserById(session.user.id) : null
  if (!user) {
    if (session.user) await clearUserSession(event)   // sesión de un usuario borrado o desactivado
    throw createError({ statusCode: 401, statusMessage: 'Inicia sesión para continuar.' })
  }
  ...
}
```

- La cookie solo guarda `{ id, name, email }` y `loggedInAt`. Los permisos y el estado salen de la base en cada petición, así que desactivar a alguien corta su sesión al instante.
- `server/middleware/auth.ts` llama a `getCurrentUser(event)` en toda `/api/**`, salvo en `PUBLIC_API`: `/api/auth/`, `/api/_auth/` (nuxt-auth-utils), `/api/oauth/register` y `/api/oauth/token`. El resultado queda en `event.context.currentUser`, así que el handler no vuelve a consultar.
- **Una ruta pública nueva** se agrega a `PUBLIC_API`. **Una página pública nueva** se agrega a `PUBLIC_PAGES` en `app/middleware/auth.global.ts`.
- `/mcp` y `/.well-known/*` no empiezan con `/api/`: el middleware no los toca.

### Email y contraseña

- `POST /api/auth/login` (`loginSchema`): `loginWithPassword` y luego `startSession`. Email desconocido y contraseña errónea responden el mismo 401 ("Email o contraseña incorrectos."). Los usuarios de sistema y los desactivados reciben 403.
- `POST /api/auth/signup` (`signupSchema`, contraseña de 10 caracteres o más): solo si `isEmailAllowed(email)`. Si el email ya existe responde 409: no se puede reclamar una cuenta existente sin contraseña.
- `isEmailAllowed` lee `NUXT_LOGIN_ALLOWED_EMAILS`, separado por comas. Una regla que empieza con `@` es un dominio; las demás son emails exactos. Vacío significa que nadie se registra solo.
- `GET /api/auth/options` → `{ google, signup }`: la pantalla de login decide qué mostrar.
- Salir: `useUserSession().clear()` (`DELETE /api/_auth/session`, de nuxt-auth-utils).
- Contraseñas: `hashPassword` y `verifyPassword` de nuxt-auth-utils (scrypt con `@adonisjs/hash` 9). El seed calcula el mismo hash con `@adonisjs/hash` directamente, porque corre fuera de Nitro. Si se cambia `runtimeConfig.hash.scrypt`, hay que cambiar también `server/database/seed.ts`.

### Google

`server/routes/auth/google.get.ts` usa `defineOAuthGoogleEventHandler`. Las credenciales salen de `runtimeConfig.oauth.google`, es decir, de `NUXT_OAUTH_GOOGLE_CLIENT_ID` y `NUXT_OAUTH_GOOGLE_CLIENT_SECRET`. `findOrCreateGoogleUser` decide así:

1. Exige `email_verified`.
2. Busca un usuario con ese `google_sub`. Si lo encuentra, entra.
3. Si no, busca uno con ese email. Si lo encuentra, guarda el `sub` y entra. Así entra con Google quien fue creado por el seed o se registró con contraseña.
4. Si no, crea el usuario, solo si el email está permitido.

Para volver a la página pedida, la pantalla de login deja la ruta en la cookie `auth_redirect` (10 min, `sameSite: lax`) antes de salir a Google. La vuelta la lee con `safeRedirectPath`. Los errores vuelven a `/login?error=<mensaje>`.

El callback de nuxt-auth-utils tipa el evento como `RequestEvent` de `nuxt/server`. En Nitro es el mismo `H3Event`, y se convierte una sola vez al inicio del callback.

### Cliente

- `app/middleware/auth.global.ts`: con login y sin `loggedIn`, navega a `/login?redirect=<fullPath>`. Con sesión, `/login` y `/signup` redirigen a `redirect`.
- Tras entrar o salir, `useAuth` llama a `reloadNuxtApp({ path })`. La recarga completa evita que las cachés de `useFetch` (configuración, preferencias, vistas, `me`) queden con datos de otro usuario.
- El plugin `app/plugins/settings.ts` carga configuración y preferencias también sin sesión. Con login reciben 401 y quedan los valores por defecto hasta entrar.

## OAuth para MCP

### Flujo

```text
Cliente MCP                               clentecrm
  │ POST /mcp (sin token) ──────────────────▶ 401  WWW-Authenticate: Bearer resource_metadata="…/.well-known/oauth-protected-resource"
  │ GET /.well-known/oauth-protected-resource ─▶ { resource: …/mcp, authorization_servers: [origen] }
  │ GET /.well-known/oauth-authorization-server ▶ { authorization_endpoint, token_endpoint, registration_endpoint, … }
  │ POST /api/oauth/register ───────────────▶ 201 { client_id, … }                     (RFC 7591)
  │ abre el navegador: /oauth/authorize?response_type=code&client_id&redirect_uri&code_challenge&code_challenge_method=S256&state&resource
  │                         └─ sin sesión → /login?redirect=… → vuelve
  │                         └─ GET /api/oauth/authorize (valida) → pantalla de consentimiento
  │                         └─ POST /api/oauth/authorize { decision } → redirect_uri?code=…&state=…
  │ POST /api/oauth/token grant_type=authorization_code&code&redirect_uri&code_verifier ─▶ { access_token, refresh_token, expires_in: 86400 }
  │ POST /mcp  Authorization: Bearer nxc_at_… ─▶ 200
  │ POST /api/oauth/token grant_type=refresh_token&refresh_token ─▶ par nuevo (el anterior deja de valer)
```

### Detalles de `oauth.service.ts`

- **Origen público:** `getPublicOrigin(event)` respeta `x-forwarded-proto` y `x-forwarded-host`. Lo usan los metadatos, el recurso (`<origen>/mcp`) y el `WWW-Authenticate`, así que todos coinciden detrás de un proxy.
- **Registro:** `oauthRegisterSchema` acepta como `redirect_uris`:
  - `https`.
  - `http` solo en loopback (`localhost`, `127.0.0.1`, `[::1]`).
  - Esquemas propios de apps (`cursor://…`).

  Rechaza `javascript:`, `data:`, `file:`, `vbscript:` y URIs con fragmento. Los errores siguen RFC 7591 (`invalid_redirect_uri`, `invalid_client_metadata`).
- **Autorización:** `validateAuthorizeRequest` comprueba el cliente, la `redirect_uri`, el scope (`mcp`) y el `resource`.
  - La `redirect_uri` debe coincidir exactamente. En loopback se admite cualquier puerto (RFC 8252 §7.3).
  - El `resource` debe ser este MCP (RFC 8707).
  - Si el cliente o la URI no son válidos, el error se muestra en la pantalla: nunca se redirige a una URI sin validar.
  - `decideAuthorization` crea el código o devuelve `error=access_denied`.
- **Canje:** el código se marca usado en el mismo `UPDATE … WHERE code_hash = $1 AND used_at IS NULL AND expires_at > now() RETURNING *`. Dos canjes simultáneos no obtienen dos tokens. Después se comprueban cliente, `redirect_uri` y PKCE. Un intento fallido quema el código.
- **Refresh:** `UPDATE api_tokens SET <par nuevo> WHERE refresh_token_hash = $1 AND client_id = $2 AND revoked_at IS NULL AND refresh_expires_at > now()`. La conexión es la misma fila; solo cambian los hashes.
- **Autenticación del cliente:** HTTP Basic (`client_secret_basic`) o en el cuerpo (`client_secret_post`). Los clientes públicos (`none`) se apoyan solo en PKCE. Los secretos se comparan con `safeEqual` (`timingSafeEqual`).
- **Errores:** `OAuthError` lleva el código OAuth. `withOAuthErrors` lo responde como `{ error, error_description }` con su estado HTTP (endpoint de tokens). `withReadableErrors` lo convierte en un error HTTP legible para la pantalla de consentimiento.
- **`resolveBearer(token)`:** busca por hash un token no revocado y no vencido, de un usuario activo que no sea de sistema. Actualiza `last_used_at` sin esperar el resultado.

### Endpoint `/mcp`

`server/mcp/index.ts` usa el `middleware` de `defineMcpHandler`:

1. **Sin login:** `Bearer` debe ser igual a `MCP_API_KEY`. En producción, la clave `dev-secret-key` responde 500.
2. **Con login, en este orden:**
   1. Si es igual a `MCP_API_KEY` (configurada y válida), entra como cuenta de servicio y la herramienta usa "Agente MCP".
   2. Si `resolveBearer(token)` encuentra un usuario, lo guarda en `event.context.mcpUser`.
   3. Si no, responde 401 con `WWW-Authenticate: Bearer resource_metadata="…"`, más `error="invalid_token"` si vino un token.

Las herramientas leen al usuario con `getMcpUser()`. Usa `useEvent()`, que requiere `nitro.experimental.asyncContext: true` en `nuxt.config.ts`:

```ts
// server/mcp/tools/add-note.ts
const author = await getMcpUser()          // persona dueña del token, o "Agente MCP"
await createNote(target, content, author.id)
```

`create-lead` deja como responsable a la persona (`ownerId`), o ninguno con la clave fija. Las actividades siguen marcadas con origen `mcp`.

### Conflicto con `@nuxtjs/mcp-toolkit`

El toolkit (0.24.5) registra respuestas 404 ("OAuth is not configured") en `/.well-known/oauth-protected-resource`, `oauth-authorization-server` y `openid-configuration`, en la raíz y bajo la ruta del MCP. `nuxt.config.ts` las quita antes de que Nitro arme las rutas:

```ts
hooks: {
  'nitro:config'(config) {
    config.handlers = config.handlers?.filter((h) => !(h?.route?.includes('/.well-known/') && String(h.handler).includes('oauth-metadata')))
  },
},
```

Al actualizar el toolkit, hay que comprobar con `curl /.well-known/oauth-protected-resource` (con login activo) que responde el JSON propio. Si el toolkit cambia el nombre del handler, el filtro deja de coincidir.

### CORS

`server/middleware/cors.ts` responde el preflight `OPTIONS` y agrega `Access-Control-Allow-Origin: *` en `/mcp`, `/.well-known/oauth-*`, `/api/oauth/register` y `/api/oauth/token`. Expone `WWW-Authenticate` y `Mcp-Session-Id` para clientes MCP que corren en el navegador. Como ninguno de esos endpoints usa cookies, `*` no abre acceso con la sesión.

## Decisiones de seguridad

- Nada secreto se guarda en claro: tokens, códigos y secretos de cliente van como `sha256`, y las contraseñas como scrypt.
- Comparaciones en tiempo constante (`safeEqual`) para la clave fija y los secretos de cliente.
- Redirecciones solo a rutas internas (`safeRedirectPath`) en login y Google.
- La cookie de sesión la sella nuxt-auth-utils con `NUXT_APP_SECRET` (`httpOnly`, `sameSite: lax`). Las rutas que cambian datos son `POST`, `PATCH` o `DELETE` con JSON, que una página de otro sitio no puede enviar con la cookie.
- `/mcp` no acepta la cookie: un sitio ajeno no puede usar la sesión del navegador contra el MCP.
- Usuarios desactivados: fuera en la petición siguiente, en el web y en el MCP.

## Límites conocidos (pendientes)

- **Sin límite de intentos** en `/api/auth/login`, `/api/auth/signup` ni `/api/oauth/*`. Detrás de un proxy conviene limitarlos ahí (p. ej. `limit_req` de nginx) hasta que haya rate limiting en la app.
- **Sin pantalla de administración de usuarios.** Crear, desactivar o borrar personas, y cambiar contraseñas, se hace con el seed o con SQL (ver [configuracion.md](./configuracion.md)).
- **Sin recuperación de contraseña** por correo.
- **Un solo scope (`mcp`):** un token puede todo lo que pueden las herramientas. Para permisos por herramienta habría que filtrar en el hook `mcp:config:resolved` del toolkit según el scope.
- **Sin limpieza periódica** de códigos usados o vencidos ni de tokens revocados. No afecta la seguridad, porque se filtran al leer, pero las tablas crecen.
- **Clientes registrados sin dueño:** el registro es público (lo exige MCP). Un cliente sin autorizaciones no puede hacer nada, pero queda en `oauth_clients`.
- **Google se probó solo sin credenciales** (vuelve al login con un mensaje). El flujo real requiere credenciales de Google Cloud.

## Cómo probar

- `pnpm exec nuxi typecheck`.
- **Sin login** (`pnpm dev`):
  - Las páginas responden 200.
  - `curl -X POST localhost:3000/mcp -H 'authorization: Bearer dev-secret-key' …` responde 200.
  - `/login` redirige a `/` y `/.well-known/oauth-protected-resource` responde 404.
- **Con login:** compilar (`pnpm build`) y arrancar con `NUXT_PUBLIC_LOGIN_ENABLED=true NUXT_APP_SECRET=… NUXT_LOGIN_ALLOWED_EMAILS=@prueba.local node .output/server/index.mjs`. Recorrer, con curl o un script:
  1. Metadatos.
  2. `POST /api/oauth/register`.
  3. Login (`POST /api/auth/login`, guardar la cookie).
  4. `POST /api/oauth/authorize { decision: 'approve', … }`.
  5. `POST /api/oauth/token` con el `code_verifier`. Reusar el mismo código debe dar `invalid_grant`.
  6. `POST /mcp` con el Bearer.
  7. `refresh_token`: el token anterior debe dar 401.
  8. Revocar en `DELETE /api/me/connections/:id` y comprobar el 401.
- **Cliente real:** `claude mcp add --transport http clentecrm http://localhost:3000/mcp` y autorizar desde el navegador. Paso a paso, con MCP Inspector y con túnel para claude.ai, en [probar-oauth-en-desarrollo.md](./probar-oauth-en-desarrollo.md).
