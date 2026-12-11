# Producción en Vercel + Supabase

Cómo tener **tu propio Clente CRM** en internet, con tus datos reales, usando Vercel (la app) y Supabase (la base PostgreSQL). Sin servidor propio y sin Docker.

> No es la demo pública (`docs/demo-vercel.md`): aquí **no** se activa `NUXT_DEMO_MODE`, los datos no se borran y el MCP queda disponible.

## Cómo funciona

- **Vercel** compila y sirve la app. Cada push a `main` de tu repositorio genera un despliegue nuevo.
- **Supabase** guarda los datos. La app se conecta por su *transaction pooler*. Cuando la app corre en Vercel, usa una conexión por instancia y sin *prepared statements* (`server/utils/db.ts`).
- **Migraciones automáticas** (por qué en el build y no al arrancar: `docs/migraciones.md`): el script `vercel-build` corre `server/database/deploy-migrate.ts` antes de `nuxt build`. Aplica las migraciones pendientes y crea los datos iniciales (pipeline, usuario por defecto). Solo corre en el entorno *Production* y solo si existe `MIGRATION_DATABASE_URL`. Si una migración falla, el despliegue falla y la versión anterior sigue en línea.

## 1. Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com). Elige la región más cercana a tus usuarios y guarda la contraseña de la base.
2. **Desactiva la Data API** (*Project Settings → Data API*, o *Integrations → Data API*). Clente CRM no la usa. Si queda activa, las tablas del esquema `public` se pueden leer con la clave `anon` del proyecto, porque Drizzle las crea sin RLS.
3. En *Connect* copia dos cadenas de conexión:

   | Cadena | Puerto | Variable | Para qué |
   | --- | --- | --- | --- |
   | **Transaction pooler** | 6543 | `NUXT_DATABASE_URL` | La app en Vercel |
   | **Session pooler** | 5432 | `MIGRATION_DATABASE_URL` | Migraciones durante el build |

   - Las migraciones no pueden usar el *transaction pooler* porque necesitan una sesión estable.
   - La *Direct connection* (`db.<proyecto>.supabase.co`) solo funciona por IPv6, y el build de Vercel no lo tiene. Por eso se usa el *session pooler* (host `*.pooler.supabase.com`).
   - Reemplaza `[YOUR-PASSWORD]` en ambas cadenas. Si la contraseña tiene caracteres especiales (`@`, `#`, `/`…), codifícala en la URL o genera una sin ellos.

## 2. Tu copia del repositorio

Haz un **fork** de `molavec/clente-crm` en tu cuenta de GitHub. Desde el fork vas a recibir las actualizaciones (ver [Actualizar](#actualizar)).

Licencia AGPLv3: si modificas el código, apunta `NUXT_PUBLIC_SOURCE_URL` a tu fork.

## 3. Proyecto en Vercel

1. *Add New → Project* e importa tu fork. Vercel detecta Nuxt y usa el script `vercel-build`, así que no hace falta configurar el build.
2. Antes de desplegar, en *Environment Variables* define estas variables **solo para Production**:

   | Variable | Valor |
   | --- | --- |
   | `NUXT_DATABASE_URL` | URL del *transaction pooler* (6543) |
   | `MIGRATION_DATABASE_URL` | URL del *session pooler* (5432) |
   | `NUXT_PUBLIC_LOGIN_ENABLED` | `true` (tipo *Config*) |
   | `NUXT_APP_SECRET` | `openssl rand -base64 32` |
   | `NUXT_LOGIN_ALLOWED_EMAILS` | Quién puede registrarse: `tu@correo.cl` o `@tuempresa.cl` |
   | `DEFAULT_USER_EMAIL` | Tu correo (usuario inicial) |
   | `DEFAULT_USER_NAME` | Tu nombre |
   | `DEFAULT_USER_PASSWORD` | Contraseña inicial de ese usuario |
   | `NUXT_MCP_API_KEY` | `openssl rand -base64 32` |
   | `NUXT_PUBLIC_SOURCE_URL` | URL de tu fork (si lo modificas) |

   - **Activa el login.** Sin él, cualquiera que tenga la URL ve y edita tus datos.
   - `DEFAULT_USER_PASSWORD` solo se usa si el usuario aún no tiene contraseña: cambiarla después no modifica la que ya existe. Una vez que entres, puedes borrarla.
   - No definas `NUXT_DEMO_MODE`, `NUXT_PUBLIC_DEMO_MODE`, `CRON_SECRET` ni `NUXT_AUTO_MIGRATE`.
   - Si usas *Preview deployments*, no les des `MIGRATION_DATABASE_URL` (de todos modos el script solo migra en Production). Si les das `NUXT_DATABASE_URL`, trabajarán sobre tus datos reales: mejor no definirla en Preview o usar un segundo proyecto de Supabase.
3. *Deploy*. En el log del build deben aparecer las líneas `[deploy-migrate] Migraciones aplicadas.` y `Usuario …: creado.`
4. Entra con tu correo y `DEFAULT_USER_PASSWORD`.
5. En *Settings → Functions*, elige como región de las funciones la misma de Supabase (o la más cercana). Cada consulta cruza esa distancia.

### Login con Google (opcional)

Crea credenciales OAuth en Google Cloud con la URI de redirección `https://<tu-dominio>/auth/google` y define `NUXT_OAUTH_GOOGLE_CLIENT_ID` y `NUXT_OAUTH_GOOGLE_CLIENT_SECRET`. Detalles en `docs/auth/configuracion.md`.

### Dominio propio (opcional)

*Settings → Domains*. Si usas login con Google, actualiza la URI de redirección.

### MCP

El servidor MCP queda en `https://<tu-dominio>/mcp` y acepta `Authorization: Bearer <NUXT_MCP_API_KEY>` u OAuth (con el login activo).

### Verificación

```bash
U=https://<tu-dominio>
curl -s -o /dev/null -w '%{http_code}\n' $U/api/health     # 200
curl -s -o /dev/null -w '%{http_code}\n' $U/api/deals      # 401 (login activo)
curl -s -o /dev/null -w '%{http_code}\n' $U/api/demo/reset # 404 (no es la demo)
```

## Actualizar

1. En GitHub, en tu fork: **Sync fork → Update branch**. Si modificaste el código, puede haber conflictos que resolver.
2. Vercel detecta el push a `main` y despliega.
3. En el build, `deploy-migrate` aplica las migraciones nuevas **antes** de compilar. Tus datos se conservan: las migraciones son incrementales.
4. Si el build falla en las migraciones, sigue en línea la versión anterior. Revisa el log del build, corrige la causa y vuelve a desplegar (*Redeploy*).

Antes de actualizar:

- Lee las notas de la versión. Si una migración borra o renombra columnas, haz antes un respaldo.
- **Respaldos:** el plan gratuito de Supabase no incluye backups descargables. Puedes hacer uno propio:

  ```bash
  pg_dump "<MIGRATION_DATABASE_URL>" -Fc -f clentecrm-$(date +%F).dump
  ```

- Entre la migración y el cambio de versión pasan unos minutos en los que el código anterior corre sobre el esquema nuevo. Las migraciones que solo agregan (tablas, columnas con valor por defecto) no causan problemas en ese lapso.

Para aplicar las migraciones a mano, sin desplegar:

```bash
MIGRATION_DATABASE_URL='<session pooler>' pnpm db:migrate-deploy
```

## Problemas frecuentes

| Síntoma | Causa probable |
| --- | --- |
| `prepared statement "…" already exists` | La app no detecta Vercel: define `NUXT_DB_SERVERLESS=true` |
| Build falla en `deploy-migrate` con `ENOTFOUND` / `ENETUNREACH` | `MIGRATION_DATABASE_URL` usa la *direct connection* (IPv6): usa el *session pooler* |
| `password authentication failed` | Contraseña sin reemplazar o con caracteres sin codificar |
| `relation does not exist` | Falta `MIGRATION_DATABASE_URL` en Production, o el build fue de Preview |
| No puedo entrar | `DEFAULT_USER_PASSWORD` vacía al primer despliegue, o el correo no coincide con `DEFAULT_USER_EMAIL` |
| Todo lento | Región de las funciones lejos de Supabase |

## Límites de los planes gratuitos

- **Vercel Hobby:** solo para uso **no comercial**. Para un negocio corresponde el plan Pro.
- **Supabase Free:** pausa el proyecto tras una semana sin actividad (se reactiva desde el panel), 500 MB de base y sin backups descargables. Para producción, considera el plan Pro.
