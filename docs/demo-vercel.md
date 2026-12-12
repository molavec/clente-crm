# Demo pública en Vercel + Neon

Cómo publicar una demo gratuita de Clente CRM **sin login**, con datos de prueba que se reinician cada día.

> ¿Quieres tu propio CRM con datos reales? Ver [Vercel + Supabase](https://molavec.github.io/clente-crm/docs/despliegue/servidor/vercel-supabase).
>
> Este documento no contiene secretos: solo nombres de variables. Los valores viven en los paneles de Vercel y Neon.

## Qué hace `DEMO_MODE`

Con `NUXT_DEMO_MODE=true`:

- **MCP desactivado:** `/mcp` responde 404. Sin login, cualquiera con la clave podría escribir.
- **Reset de datos:** se habilita `GET /api/demo/reset` (`server/api/demo/reset.get.ts`), que exige `Authorization: Bearer <CRON_SECRET>`. Borra todo salvo los usuarios (deals, contactos, empresas, notas, pipelines, vistas, configuración, tokens) y carga los datos ficticios de `server/database/demo-data.ts`.
- **Conexión para serverless:** una conexión por instancia y sin prepared statements, adecuado para el pooler de Neon.

Con `NUXT_PUBLIC_DEMO_MODE=true` se muestra el banner "Demo pública" (`AppDemoBanner`).

Fuera de la demo (Docker, desarrollo) nada cambia: `/api/demo/reset` responde 404.

## 1. Base de datos en Neon

1. Crea un proyecto gratuito en [neon.tech](https://neon.tech). Usa una base **exclusiva** para la demo, nunca una con datos reales. No hace falta seguir el "prompt para agentes" que ofrece Neon: la app ya se conecta con su driver actual.
2. En *Connect* copia las dos cadenas de conexión. Apuntan a la misma base y solo cambia el host:

   | Tipo | Cómo se reconoce | Para qué |
   | --- | --- | --- |
   | **Directa** | *Connection pooling* apagado; host sin `-pooler` | Migraciones y seed desde tu equipo |
   | **Pooled** | *Connection pooling* encendido; host con `-pooler` | Vercel (muchas conexiones cortas) |

3. Guárdalas en `.env.demo`, en la raíz del repo. Git lo ignora (`.env.*` en `.gitignore`) y no lo lee ninguna app: solo sirve para cargar la URL en la terminal. No uses `.env`, que es tu entorno local, porque `pnpm dev` pasaría a trabajar sobre la base de la demo.

   ```bash
   # .env.demo  (chmod 600 .env.demo)
   DATABASE_URL='postgresql://USUARIO:CLAVE@ep-xxxx.REGION.aws.neon.tech/neondb?sslmode=require'
   DATABASE_URL_POOLED='postgresql://USUARIO:CLAVE@ep-xxxx-pooler.REGION.aws.neon.tech/neondb?sslmode=require'
   ```

   `DATABASE_URL` (directa) la usan los scripts. `DATABASE_URL_POOLED` es solo una referencia para copiar en Vercel.

4. Aplica las migraciones y carga los datos:

   ```bash
   set -a && . ./.env.demo && set +a
   pnpm db:migrate
   DEFAULT_USER_EMAIL=demo@clentecrm.local DEFAULT_USER_NAME='Usuario Demo' pnpm db:seed-demo
   ```

   - `db:seed-demo` **borra** los datos de esa base. Revisa que la URL sea la de la demo.
   - El script también lee tu `.env` local. Si ahí está `DEFAULT_USER_EMAIL` con tu correo, terminaría publicado en la demo: por eso se pasa el usuario de demo explícitamente.

## 2. Proyecto en Vercel

1. *Add New → Project* e importa el repositorio. Vercel detecta Nuxt y no hace falta configurar el build.
2. En *Settings → Environment Variables* define (entornos Production y Preview):

   | Variable | Tipo | Valor |
   | --- | --- | --- |
   | `NUXT_DATABASE_URL` | Secret | URL **pooled** de Neon |
   | `DATABASE_URL` | Secret | La misma URL (la usa `nuxt.config.ts` como valor por defecto) |
   | `NUXT_DEMO_MODE` | Config | `true` |
   | `NUXT_PUBLIC_DEMO_MODE` | **Config** | `true` |
   | `CRON_SECRET` | Secret | Aleatorio: `openssl rand -base64 32` |
   | `NUXT_MCP_API_KEY` | Secret | Aleatorio (MCP está apagado, pero evita el valor de desarrollo) |

   - Vercel no guarda una variable `NUXT_PUBLIC_*` de tipo *Secret* ("Remove the public framework prefix…"): ese prefijo envía el valor al navegador. Para `NUXT_PUBLIC_DEMO_MODE` es lo esperado (solo activa el banner), así que elige **Config**. Ningún secreto debe llevar ese prefijo.
   - No definas `NUXT_PUBLIC_LOGIN_ENABLED`, `NUXT_AUTO_MIGRATE` ni `DEFAULT_USER_EMAIL` (sin ella se usa `demo@clentecrm.local`). Las migraciones se aplican a mano (paso 1), porque el arranque automático está pensado para Docker.
   - Las variables solo se aplican a despliegues nuevos: tras cambiar una, haz *Redeploy*.

3. Despliega. Si al importar no se creó un despliegue, o la lista de *Deployments* está vacía:
   - En *Settings → Git* revisa que el repo esté conectado y que *Production Branch* sea `main`. Si el repo no aparece, da acceso a la app de Vercel en GitHub (*Settings → Applications → Vercel → Configure*).
   - Conectar el repo no despliega lo que ya existe: lanza el primero a mano (*Deployments → Create Deployment*, rama `main`) o con un push nuevo. Desde ahí, cada push a `main` despliega solo.

### Verificación

```bash
U=https://<tu-demo>.vercel.app
curl -s -o /dev/null -w '%{http_code}\n' $U/api/health                     # 200
curl -s -o /dev/null -w '%{http_code}\n' $U/api/demo/reset                 # 401
curl -s -o /dev/null -w '%{http_code}\n' -X POST $U/mcp                    # 404
curl -sL $U/deals | grep -o 'demoMode:[a-z]*'                              # demoMode:true (banner)
```

Si `/api/demo/reset` responde 404, falta `NUXT_DEMO_MODE`. Si sale `demoMode:false`, falta `NUXT_PUBLIC_DEMO_MODE` o el *Redeploy*.

### Reinicio diario (Vercel Cron)

`vercel.json` programa `GET /api/demo/reset` todos los días a las 06:00 UTC. Vercel envía `Authorization: Bearer $CRON_SECRET` automáticamente, siempre que la variable se llame exactamente `CRON_SECRET`. En el plan Hobby solo se permite un cron diario.

Para probarlo a mano:

```bash
curl -H "Authorization: Bearer <CRON_SECRET>" https://<tu-demo>.vercel.app/api/demo/reset
```

### Repositorio público

- La demo puede salir del mismo repo público: el código no contiene secretos.
- En *Settings → Git*, deja activada la aprobación para deploys de PRs desde forks. Así nadie corre código ajeno con tus variables.
- Si cambias el código, `NUXT_PUBLIC_SOURCE_URL` debe apuntar a tu repo (AGPLv3).

### Cambios de esquema

Vercel despliega el código pero **no** aplica migraciones. Cuando un push a `main` incluya migraciones nuevas, aplícalas en Neon antes o justo después del push; si no, la demo falla con errores como `relation does not exist`:

```bash
set -a && . ./.env.demo && set +a && pnpm db:migrate
```

Si agregaste tablas o datos de demo, corre también el reset (cron *Run* en *Settings → Cron Jobs*, o el `curl` de arriba).

### Problemas frecuentes

| Síntoma | Causa probable |
| --- | --- |
| Error 500 o de conexión | `NUXT_DATABASE_URL` no es la pooled o le falta `sslmode=require` |
| `relation does not exist` | Faltó `pnpm db:migrate` contra Neon |
| El cron responde 401 | La variable no se llama exactamente `CRON_SECRET`, o falta *Redeploy* |
| Sin banner | `NUXT_PUBLIC_DEMO_MODE` ausente, no es *Config*, o falta *Redeploy* |
| La primera carga tarda | Neon suspendió la base por inactividad (normal en el plan gratuito) |

## Límites del plan gratuito

- **Vercel Hobby:** solo para uso no comercial, un cron diario y funciones con tiempo máximo limitado. El reset tarda menos de un segundo.
- **Neon Free:** la base se suspende sin uso. La primera petición tras la pausa tarda un poco más.

## Probar en local

```bash
NUXT_DEMO_MODE=true NUXT_PUBLIC_DEMO_MODE=true CRON_SECRET=x pnpm dev
curl localhost:3000/api/demo/reset                              # 401
curl -H "Authorization: Bearer x" localhost:3000/api/demo/reset # 200 (borra tu base local)
```
