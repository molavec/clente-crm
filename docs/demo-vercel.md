# Demo pública en Vercel + Neon

Cómo publicar una demo gratuita de Clente CRM **sin login**, con datos de prueba que se reinician cada día.

> Este documento no contiene secretos: solo nombres de variables. Los valores viven en los paneles de Vercel y Neon.

## Qué hace `DEMO_MODE`

Con `NUXT_DEMO_MODE=true`:

- **MCP desactivado:** `/mcp` responde 404. Sin login, cualquiera con la clave podría escribir.
- **Reset de datos:** se habilita `GET /api/demo/reset` (`server/api/demo/reset.get.ts`), que exige `Authorization: Bearer <CRON_SECRET>`. Borra todo salvo los usuarios (deals, contactos, empresas, notas, pipelines, vistas, configuración, tokens) y carga los datos ficticios de `server/database/demo-data.ts`.
- **Conexión para serverless:** una conexión por instancia y sin prepared statements, adecuado para el pooler de Neon.

Con `NUXT_PUBLIC_DEMO_MODE=true` se muestra el banner "Demo pública" (`AppDemoBanner`).

Fuera de la demo (Docker, desarrollo) nada cambia: `/api/demo/reset` responde 404.

## 1. Base de datos en Neon

1. Crea un proyecto gratuito en [neon.tech](https://neon.tech). Usa una base **exclusiva** para la demo, nunca una con datos reales.
2. Copia dos cadenas de conexión:
   - **Directa**, para las migraciones desde tu equipo.
   - **Pooled** (host con `-pooler`), para Vercel.
3. Desde tu equipo, aplica las migraciones y carga los datos:

   ```bash
   DATABASE_URL='<url directa>' pnpm db:migrate
   DATABASE_URL='<url directa>' pnpm db:seed-demo
   ```

   `db:seed-demo` **borra** los datos de esa base. No lo apuntes a otra.

## 2. Proyecto en Vercel

1. *Add New → Project* e importa el repositorio. Vercel detecta Nuxt y no hace falta configurar el build.
2. En *Settings → Environment Variables* (Production), define:

   | Variable | Valor |
   | --- | --- |
   | `NUXT_DATABASE_URL` | URL **pooled** de Neon |
   | `DATABASE_URL` | La misma URL (la usa `nuxt.config.ts` como valor por defecto) |
   | `NUXT_DEMO_MODE` | `true` |
   | `NUXT_PUBLIC_DEMO_MODE` | `true` |
   | `CRON_SECRET` | Aleatorio: `openssl rand -base64 32` |
   | `NUXT_MCP_API_KEY` | Aleatorio (MCP está apagado, pero evita el valor de desarrollo) |

   No actives `NUXT_PUBLIC_LOGIN_ENABLED` ni `NUXT_AUTO_MIGRATE`. Las migraciones se aplican a mano (paso 1), porque el arranque automático está pensado para Docker.

3. Despliega.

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

## Límites del plan gratuito

- **Vercel Hobby:** solo para uso no comercial, un cron diario y funciones con tiempo máximo limitado. El reset tarda menos de un segundo.
- **Neon Free:** la base se suspende sin uso. La primera petición tras la pausa tarda un poco más.

## Probar en local

```bash
NUXT_DEMO_MODE=true NUXT_PUBLIC_DEMO_MODE=true CRON_SECRET=x pnpm dev
curl localhost:3000/api/demo/reset                              # 401
curl -H "Authorization: Bearer x" localhost:3000/api/demo/reset # 200 (borra tu base local)
```
