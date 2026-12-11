# Autenticación: guía de configuración

Esta guía es para quien instala y administra un servidor de clentecrm. Explica qué opciones de acceso hay, cómo activarlas y cómo conectar agentes IA por MCP. Los detalles de implementación están en [tecnico.md](./tecnico.md), y cómo probar la conexión OAuth de un asistente en tu equipo, en [probar-oauth-en-desarrollo.md](./probar-oauth-en-desarrollo.md).

## Qué opciones hay

clentecrm funciona de dos maneras:

| | **Sin login** (por defecto) | **Con login** |
| --- | --- | --- |
| Para qué | Uso personal, en tu equipo o en una red privada | Un equipo de varias personas, o un servidor expuesto a internet |
| Quién entra a la app | Cualquiera que llegue a la URL | Solo personas con cuenta |
| A nombre de quién quedan las acciones | Del usuario por defecto (`DEFAULT_USER_EMAIL`) | De quien inició sesión |
| Cómo se conectan los agentes IA | Una clave fija (`MCP_API_KEY`) | OAuth (el agente pide permiso en el navegador), claves personales o la clave fija |
| A nombre de quién quedan las acciones del agente | "Agente MCP" | De la persona que autorizó al agente |

Con login, cada persona puede entrar de estas formas:

- **Email y contraseña.** Siempre disponible.
- **Google.** Opcional: el botón aparece solo si configuras las credenciales.
- **Registro propio.** Solo para los dominios o emails que autorices. Si no autorizas ninguno, nadie se registra solo.

> [!WARNING]
> Sin login, cualquiera que llegue a la URL puede ver y cambiar todo. No expongas a internet un servidor sin login.

## Sin login (por defecto)

No hay que configurar nada para la app. Solo cambia la clave de los agentes IA antes de exponer el servidor:

```bash
# .env (desarrollo) o NUXT_MCP_API_KEY en el entorno de producción
MCP_API_KEY=una-clave-larga-y-aleatoria
```

Para generar una clave usa `openssl rand -base64 32`. En producción, con la clave de ejemplo (`dev-secret-key`), el servidor MCP rechaza todas las peticiones.

## Activar el login

### 1. Variables de entorno

```bash
NUXT_PUBLIC_LOGIN_ENABLED=true
NUXT_APP_SECRET=<openssl rand -base64 32>     # sella la cookie de sesión; 32 caracteres o más
NUXT_LOGIN_ALLOWED_EMAILS=@miempresa.cl        # opcional: quién puede registrarse
```

- `NUXT_APP_SECRET` es **obligatorio** con login. Guárdalo bien y no lo cambies sin motivo: si cambia, todas las sesiones se cierran y cada persona tiene que volver a entrar. Si falta, el login responde con un error 500 ("appSecret is not set").
- Estas variables se leen al arrancar: no hace falta recompilar, solo reiniciar el servidor.

### 2. Crear la primera cuenta

El usuario por defecto (`DEFAULT_USER_EMAIL`) pasa a ser tu cuenta de administración. Dale una contraseña con el seed:

```bash
# en el servidor, con el .env apuntando a la base de producción
DEFAULT_USER_NAME="Tu nombre"
DEFAULT_USER_EMAIL=tu@miempresa.cl
DEFAULT_USER_PASSWORD=una-contraseña-de-10-o-más-caracteres

pnpm db:seed
```

El seed no sobrescribe una contraseña que ya existe. Después de usarlo puedes quitar `DEFAULT_USER_PASSWORD` del `.env`.

Si ya tenías datos sin login, quedaron a nombre de `DEFAULT_USER_EMAIL`. Usa ese mismo email y seguirán siendo tuyos.

### 3. Entrar

Abre la app. Te lleva a `/login`; entra con el email y la contraseña del paso anterior. Tu nombre aparece en **Cuenta**, al pie de la barra lateral, junto con la opción para cerrar sesión. La sesión dura 30 días.

## Quién puede registrarse

`NUXT_LOGIN_ALLOWED_EMAILS` es una lista separada por comas:

| Regla | Permite |
| --- | --- |
| `@miempresa.cl` | Cualquier email de ese dominio |
| `ana@example.com` | Solo ese email |
| *(vacío)* | Nadie: la página de registro no aparece |

Ejemplo: `NUXT_LOGIN_ALLOWED_EMAILS=@miempresa.cl,@socio.com,ana@example.com`

Las personas permitidas se registran en `/signup` (enlace "Regístrate" en la pantalla de login) con nombre, email y una contraseña de al menos 10 caracteres. La misma lista decide quién puede crear una cuenta nueva entrando con Google.

## Entrar con Google

### 1. Crea las credenciales en Google Cloud

1. Abre [Google Cloud Console](https://console.cloud.google.com/) → **APIs y servicios** → **Credenciales**.
2. Si es la primera vez, configura la **pantalla de consentimiento de OAuth**: tipo **Externo** (o **Interno** si todo tu equipo usa Google Workspace), con el nombre de la app y tu email.
3. **Crear credenciales** → **ID de cliente de OAuth** → tipo **Aplicación web**.
4. En **URI de redireccionamiento autorizados** agrega la dirección de vuelta, que termina en `/auth/google`:
   - Producción: `https://crm.miempresa.cl/auth/google`
   - Desarrollo: `http://localhost:3000/auth/google`
5. Copia el **ID de cliente** y el **secreto del cliente**.

### 2. Configura el servidor

```bash
NUXT_OAUTH_GOOGLE_CLIENT_ID=123456789-abc.apps.googleusercontent.com
NUXT_OAUTH_GOOGLE_CLIENT_SECRET=GOCSPX-...
```

Reinicia y aparece el botón **Continuar con Google**.

### Cómo decide quién entra

- Si el email de Google ya tiene cuenta en clentecrm, entra a esa cuenta y quedan enlazadas, aunque la cuenta se haya creado con contraseña.
- Si no tiene cuenta, se crea una solo si el email está en `NUXT_LOGIN_ALLOWED_EMAILS`.
- Google debe haber verificado el email.

Si Google responde `redirect_uri_mismatch`, la URL de vuelta no coincide con la registrada (fíjate en `http` frente a `https` y en el puerto). Detrás de un proxy, revisa también la sección [Detrás de un proxy](#detrás-de-un-proxy). Si hace falta, puedes fijar la dirección con `NUXT_OAUTH_GOOGLE_REDIRECT_URL=https://crm.miempresa.cl/auth/google`.

## Conectar agentes IA (MCP)

clentecrm expone un servidor MCP en `https://<tu-dominio>/mcp`. La URL exacta y el comando para Claude Code están en **Configuración → Agentes IA (MCP)**.

### Sin login: clave fija

El cliente envía la clave en la cabecera `Authorization`:

```bash
claude mcp add --transport http clentecrm https://crm.miempresa.cl/mcp \
  --header "Authorization: Bearer <MCP_API_KEY>"
```

En clientes que se configuran con JSON (Claude Desktop, Cursor y otros):

```json
{
  "mcpServers": {
    "clentecrm": {
      "type": "http",
      "url": "https://crm.miempresa.cl/mcp",
      "headers": { "Authorization": "Bearer <MCP_API_KEY>" }
    }
  }
}
```

Todo lo que hace el agente queda a nombre de **Agente MCP**.

### Con login: OAuth (recomendado)

El agente no necesita ninguna clave. Basta con la URL:

```bash
claude mcp add --transport http clentecrm https://crm.miempresa.cl/mcp
```

1. La primera vez que el cliente se conecta (en Claude Code, con `/mcp` → **Authenticate**), abre el navegador en clentecrm.
2. Si no tienes sesión, entra con tu cuenta.
3. Aparece la pantalla **Autorizar acceso**, con el nombre del cliente y lo que podrá hacer. Pulsa **Aprobar**.
4. El navegador vuelve al cliente y el agente queda conectado.

Lo que hace el agente queda **a tu nombre**: las notas firmadas por ti y los deals con tu nombre como responsable, marcados como hechos por un agente.

El acceso se renueva solo. Si el agente deja de usarse durante 90 días, tendrás que volver a autorizarlo.

Funciona con cualquier cliente que siga la autorización de MCP, como Claude Code, Claude Desktop o los conectores personalizados de claude.ai. Los clientes que corren en la nube, como los conectores de claude.ai, necesitan que el servidor sea accesible desde internet con HTTPS.

### Con login: clave personal

Para scripts o clientes sin soporte de OAuth:

1. Ve a **Configuración → Agentes IA (MCP)** → **Nueva clave personal**, ponle un nombre (p. ej. "Script de reportes") y pulsa **Crear clave**.
2. Copia la clave (`nxc_key_…`). **Se muestra una sola vez.**
3. Úsala como la clave fija: `Authorization: Bearer nxc_key_…`.

Actúa a tu nombre y no vence hasta que la revoques.

### Con login: clave fija como cuenta de servicio

Si defines `NUXT_MCP_API_KEY` (con un valor distinto de `dev-secret-key`), esa clave sigue funcionando con login. Sus acciones quedan a nombre de **Agente MCP**. Sirve para integraciones que no pertenecen a una persona. Si no la necesitas, déjala vacía: con login, sin clave fija solo valen los accesos de cada persona.

### Ver y revocar accesos

En **Configuración → Agentes IA (MCP) → Conexiones** cada persona ve sus agentes autorizados y sus claves, con la fecha de creación y del último uso. **Revocar** corta el acceso al instante: la siguiente petición del agente recibe un error 401 y el cliente tendrá que pedir autorización de nuevo.

## Administrar personas

Por ahora no hay una pantalla de administración. Estas tareas se hacen con SQL en la base, por ejemplo con `pnpm db:studio` o con `psql`:

```sql
-- Ver las cuentas
select name, email, disabled_at, last_login_at from users where not is_system order by created_at;

-- Desactivar a alguien: no puede entrar, su sesión se corta en la siguiente petición
-- y sus agentes y claves dejan de funcionar. Sus deals y notas se conservan.
update users set disabled_at = now() where lower(email) = 'persona@miempresa.cl';

-- Reactivar
update users set disabled_at = null where lower(email) = 'persona@miempresa.cl';
```

Para **cambiar o restablecer una contraseña**, genera el hash en el directorio del proyecto y guárdalo:

```bash
node --input-type=module -e "import { Hash } from '@adonisjs/hash'; import { Scrypt } from '@adonisjs/hash/drivers/scrypt'; console.log(await new Hash(new Scrypt({})).make(process.argv[1]))" 'la-nueva-contraseña'
```

```sql
update users set password_hash = '<el hash que imprimió el comando>' where lower(email) = 'persona@miempresa.cl';
```

Para **agregar a alguien sin registro abierto**, agrega su email a `NUXT_LOGIN_ALLOWED_EMAILS`, reinicia y pídele que se registre en `/signup` o que entre con Google.

No hay recuperación de contraseña por correo.

## Detrás de un proxy

Si clentecrm está detrás de nginx, Caddy, Traefik o un balanceador, el proxy debe pasar el host y el protocolo originales. Con ellos se arman las direcciones que reciben los agentes y Google; si faltan, los clientes recibirán direcciones `http://localhost:3000/…` que no funcionan.

```nginx
location / {
  proxy_pass http://127.0.0.1:3000;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-Host $host;
  proxy_set_header X-Forwarded-Proto $scheme;
}
```

Para comprobarlo, con el login activo, abre `https://<tu-dominio>/.well-known/oauth-protected-resource`. El campo `resource` debe ser `https://<tu-dominio>/mcp`.

La app aún no limita los intentos de login. En un servidor público conviene limitarlos en el proxy para `/api/auth/` y `/api/oauth/`, por ejemplo con `limit_req` de nginx.

## Variables de entorno

| Variable | Por defecto | Para qué |
| --- | --- | --- |
| `NUXT_PUBLIC_LOGIN_ENABLED` | `false` | Activa el login. |
| `NUXT_APP_SECRET` | — | Sella la cookie de sesión. Obligatorio con login (32 caracteres o más). |
| `NUXT_LOGIN_ALLOWED_EMAILS` | vacío | Dominios (`@empresa.cl`) o emails que pueden registrarse o crear cuenta con Google. |
| `NUXT_OAUTH_GOOGLE_CLIENT_ID` | vacío | Login con Google (junto con el secreto). |
| `NUXT_OAUTH_GOOGLE_CLIENT_SECRET` | vacío | Login con Google. |
| `NUXT_OAUTH_GOOGLE_REDIRECT_URL` | automática | Fija la URL de vuelta de Google, si la automática no sirve. |
| `NUXT_MCP_API_KEY` (`MCP_API_KEY` en `.env`) | `dev-secret-key` | Clave fija de MCP. Sin login es la única forma de conectar agentes; con login, una cuenta de servicio opcional. |
| `DEFAULT_USER_NAME`, `DEFAULT_USER_EMAIL` | `Usuario Demo`, `demo@clentecrm.local` | Usuario que crea el seed. Sin login, es el usuario de todas las acciones. |
| `DEFAULT_USER_PASSWORD` | vacío | Contraseña que el seed le pone al usuario por defecto (solo si aún no tiene una). |

## Problemas frecuentes

| Síntoma | Causa y solución |
| --- | --- |
| Error 500 "appSecret is not set" al entrar | Falta `NUXT_APP_SECRET`. |
| No aparece el botón de Google | Faltan `NUXT_OAUTH_GOOGLE_CLIENT_ID` o `NUXT_OAUTH_GOOGLE_CLIENT_SECRET`, o no se reinició el servidor. |
| Google responde `redirect_uri_mismatch` | La URL de vuelta registrada en Google no es `https://<tu-dominio>/auth/google`, o el proxy no pasa el host o el protocolo. |
| "Ese email no está habilitado para registrarse" (o "para entrar", con Google) | El email no está en `NUXT_LOGIN_ALLOWED_EMAILS`. |
| "Tu cuenta está desactivada" | Alguien puso `disabled_at` en la cuenta (ver [Administrar personas](#administrar-personas)). |
| "Ya existe una cuenta con ese email" al registrarse | La cuenta existe (p. ej. la creó el seed). Entra con Google o pide que te pongan contraseña. |
| El agente responde 401 | La clave o el token no son válidos o fueron revocados. Con OAuth, vuelve a autenticar desde el cliente (en Claude Code: `/mcp` → **Authenticate**). |
| El cliente MCP no encuentra cómo autenticarse | El login no está activo (sin login no hay OAuth: usa la clave fija), o el proxy no deja pasar `/.well-known/`. |
| Error 500 "MCP_API_KEY no configurada para producción" | Sin login, en producción hace falta `NUXT_MCP_API_KEY` con un valor distinto de `dev-secret-key`. |
