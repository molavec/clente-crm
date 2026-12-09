# Conectar un asistente de IA con OAuth en desarrollo

Cómo probar en tu equipo que un asistente de IA (Claude Code, MCP Inspector, claude.ai…) se conecta a clentecrm por OAuth, con tu cuenta. La configuración para producción está en [configuracion.md](./configuracion.md#conectar-agentes-ia-mcp) y el detalle del flujo en [tecnico.md](./tecnico.md#oauth-para-mcp).

## ¿Es posible?

Sí, con el **login activo**. Sin login no hay personas que autoricen, así que solo funciona la clave fija `MCP_API_KEY`.

Cómo funciona:

1. Agregas la URL `…/mcp` en el asistente, sin clave.
2. El asistente recibe un 401 y encuentra el servidor OAuth de clentecrm.
3. Se registra solo y abre tu navegador.
4. Entras con tu cuenta y apruebas el acceso.
5. El asistente recibe un token y lo renueva por su cuenta.

Desde ahí, lo que hace el asistente queda **a tu nombre**.

Qué necesita cada asistente para probarlo en tu equipo:

| Asistente | Desde dónde se conecta | ¿Necesita túnel? |
| --- | --- | --- |
| Claude Code | Tu equipo | No |
| MCP Inspector | Tu equipo (navegador) | No |
| Cursor y otros clientes de escritorio con OAuth | Tu equipo | No |
| Conectores de claude.ai y de Claude Desktop | Servidores de Anthropic | **Sí**: tienen que llegar a tu servidor por HTTPS |

## 1. Activa el login en dev

Agrega esto al `.env`:

```bash
NUXT_PUBLIC_LOGIN_ENABLED=true
NUXT_APP_SECRET=<el resultado de: openssl rand -base64 32>
DEFAULT_USER_PASSWORD=una-clave-de-prueba-123
```

Después:

```bash
pnpm db:seed   # pone esa contraseña al usuario por defecto (DEFAULT_USER_EMAIL), si no tenía
pnpm dev       # reinícialo: el .env se lee al arrancar
```

Abre `http://localhost:3000`. Te lleva a `/login`; entra con `DEFAULT_USER_EMAIL` y esa contraseña.

Para comprobar que el servidor OAuth está activo:

```bash
curl http://localhost:3000/.well-known/oauth-protected-resource
# {"resource":"http://localhost:3000/mcp","authorization_servers":["http://localhost:3000"],…}
```

Si responde 404, el login no está activo: revisa el `.env` y reinicia.

Para volver al modo sin login, pon `NUXT_PUBLIC_LOGIN_ENABLED=false` y reinicia. Los datos no cambian.

> [!IMPORTANT]
> No configures la cabecera `Authorization` en el asistente. Si le pones `Bearer dev-secret-key`, en desarrollo esa clave entra como cuenta de servicio, sin pedir autorización, y las acciones quedan a nombre de "Agente MCP". Así no estarías probando OAuth.

## 2. Asistentes en tu equipo

### Claude Code

```bash
claude mcp add --transport http clentecrm-dev http://localhost:3000/mcp
```

1. Abre Claude Code y escribe `/mcp`. `clentecrm-dev` aparece como pendiente de autenticación.
2. Elígelo y selecciona **Authenticate**. Se abre el navegador.
3. Si no tienes sesión, entra. Verás **Autorizar acceso** con el nombre del cliente. Pulsa **Aprobar**.
4. El navegador vuelve a Claude Code y el servidor queda conectado, con sus herramientas (`create-lead`, `add-note`, …).

Para empezar de nuevo:

```bash
claude mcp remove clentecrm-dev
```

Revoca también la conexión en clentecrm (ver [Comprueba que funciona](#4-comprueba-que-funciona)).

### MCP Inspector

Es la herramienta oficial para depurar servidores MCP. Muestra cada paso del flujo OAuth.

```bash
npx @modelcontextprotocol/inspector
```

1. En la página que abre, elige el transporte **Streamable HTTP** y la URL `http://localhost:3000/mcp`.
2. Pulsa **Connect** para el flujo completo, o abre los ajustes de autenticación para recorrerlo paso a paso: metadatos, registro del cliente, autorización y canje del código.
3. Con el token, **List Tools** debe mostrar las herramientas de clentecrm.

El Inspector corre en el navegador (`http://localhost:6274`). Funciona porque clentecrm responde CORS en `/mcp`, `/.well-known/oauth-*` y `/api/oauth/{register,token}`.

### Otros clientes de escritorio

Configura solo la URL, sin `headers`:

```json
{
  "mcpServers": {
    "clentecrm-dev": { "type": "http", "url": "http://localhost:3000/mcp" }
  }
}
```

El cliente debe soportar la autorización de MCP: OAuth con registro dinámico y PKCE. Si no la soporta, usa una [clave personal](./configuracion.md#con-login-clave-personal).

## 3. Asistentes en la nube (con túnel)

Los conectores de claude.ai y de Claude Desktop se conectan desde servidores de Anthropic, que no ven tu `localhost`. Necesitas una dirección pública con HTTPS que llegue a tu `pnpm dev`.

> [!WARNING]
> Mientras el túnel está abierto, tu servidor de desarrollo está en internet. El login lo protege, pero no uses datos reales y cierra el túnel al terminar.

### Abre el túnel

Por ejemplo con [ngrok](https://ngrok.com/):

```bash
ngrok http 3000
# Forwarding  https://abc123.ngrok-free.app -> http://localhost:3000
```

### Permite el host del túnel en Vite

El servidor de desarrollo rechaza los hosts que no conoce, incluido `/mcp`:

```text
Blocked request. This host ("abc123.ngrok-free.app") is not allowed.
```

Agrega el dominio del túnel en `nuxt.config.ts`, solo para desarrollo, y reinicia `pnpm dev`:

```ts
export default defineNuxtConfig({
  $development: {
    vite: { server: { allowedHosts: ['.ngrok-free.app'] } },  // el punto inicial permite cualquier subdominio
  },
  // …
})
```

No lo subas al repositorio si es solo para tu prueba.

### Comprueba la dirección pública

```bash
curl https://abc123.ngrok-free.app/.well-known/oauth-protected-resource
```

El campo `resource` debe ser `https://abc123.ngrok-free.app/mcp`. clentecrm arma las direcciones con el `Host` y el `X-Forwarded-Proto` que recibe.

Si sale `http://localhost:3000/mcp`, el túnel está cambiando el host. Configúralo para que lo conserve; ngrok lo conserva por defecto. Si no, el asistente rechazará los metadatos o fallará con "El recurso pedido no es este servidor MCP".

### Agrega el conector

En claude.ai: **Configuración → Conectores → Agregar conector personalizado**. Usa la URL `https://abc123.ngrok-free.app/mcp` y deja vacíos los campos de OAuth (client ID y secreto): el cliente se registra solo.

Al conectar se abre una pestaña con tu túnel. Entra con tu cuenta de clentecrm, que tiene su propia sesión en ese dominio, y pulsa **Aprobar**.

Los túneles gratuitos de ngrok muestran una página de aviso la primera vez que se abren en el navegador. Pulsa **Visit Site** y continúa.

Los túneles gratuitos cambian de dirección en cada arranque. Si cambia, el conector deja de funcionar: elimínalo y agrégalo con la dirección nueva.

## 4. Comprueba que funciona

1. Pídele al asistente algo que deje rastro, por ejemplo: *"Agrega una nota al deal X que diga 'prueba OAuth'"*.
2. Abre ese deal en clentecrm: la nota debe estar **firmada por ti**, no por "Agente MCP".
3. Ve a **Configuración → Agentes IA (MCP)**. En **Conexiones** aparece el asistente, con el nombre con que se registró, tipo OAuth y fecha de último uso.
4. Pulsa **Revocar**. La siguiente petición del asistente recibe un 401, y el asistente debe pedir autorización otra vez (en Claude Code: `/mcp` → **Authenticate**).

Para ver qué quedó en la base:

```sql
select c.client_name, t.token_prefix, t.last_used_at, t.revoked_at
from api_tokens t left join oauth_clients c on c.id = t.client_id
order by t.created_at desc;
```

### Limpiar los datos de prueba

Los clientes que se registran solos quedan en `oauth_clients`. Al borrarlos se borran también sus códigos y tokens:

```sql
delete from oauth_clients where client_name = '<nombre del cliente de prueba>';
```

## Problemas frecuentes

| Síntoma | Causa y solución |
| --- | --- |
| El asistente se conecta sin pedir autorización | Tiene configurada la cabecera `Authorization` con `dev-secret-key` (cuenta de servicio). Quítala. |
| `/.well-known/oauth-protected-resource` responde 404 | El login no está activo: `NUXT_PUBLIC_LOGIN_ENABLED=true` en el `.env` y reinicia `pnpm dev`. |
| Error 500 "appSecret is not set" al entrar | Falta `NUXT_APP_SECRET`. |
| "Blocked request. This host … is not allowed" | Falta el dominio del túnel en `vite.server.allowedHosts` (ver arriba). |
| `resource` con `http://localhost:3000` en el túnel, o "El recurso pedido no es este servidor MCP" | El túnel no conserva el host o el protocolo. |
| "La dirección de vuelta no coincide con la registrada por la aplicación" | El asistente reusó un registro con otra dirección de vuelta. Elimina el servidor del asistente, agrégalo de nuevo y, si sigue, borra el cliente en `oauth_clients`. |
| "La aplicación que pide acceso no está registrada" | Borraste el cliente en la base y el asistente lo recuerda. Elimínalo del asistente y agrégalo de nuevo. |
| 401 después de haber funcionado | La conexión se revocó, el token venció sin renovarse o la cuenta está desactivada. Vuelve a autenticar desde el asistente. |
