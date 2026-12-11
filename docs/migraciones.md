# Migraciones según el entorno

Quién aplica las migraciones de la base de datos depende de dónde corre Clente CRM. La regla es la misma en todos los casos: **migrar una sola vez, y antes de que el código nuevo atienda peticiones**. Lo que cambia es *dónde* se hace.

## Resumen

| Entorno | Quién migra | Cuándo |
| --- | --- | --- |
| Desarrollo | `pnpm db:migrate` (a mano) | Al generar una migración |
| Docker | Plugin `server/plugins/bootstrap.ts` (`NUXT_AUTO_MIGRATE=true`) | Al arrancar el contenedor |
| VPS con el código directo | El plugin, o `pnpm db:migrate` en el script de despliegue | Al reiniciar o al desplegar |
| Vercel + Supabase | `vercel-build` → `server/database/deploy-migrate.ts` | En el build, antes de publicar |
| Demo (Vercel + Neon) | A mano con `.env.demo` | Cuando hay migraciones nuevas |

## Servidor de larga duración: el plugin

`server/plugins/bootstrap.ts` corre **cada vez que arranca el servidor**, si `NUXT_AUTO_MIGRATE=true`. Aplica las migraciones y crea los datos iniciales antes de atender peticiones. La imagen Docker lo trae activado por defecto. En desarrollo está apagado y se usa `pnpm db:migrate`.

Con Docker o en un VPS (`node .output/server/index.mjs`, pm2, systemd…), el servidor es **un proceso que vive mucho tiempo**:

- Arranca una vez por despliegue, así que migra una vez.
- Si la migración falla, el proceso no arranca y el error queda en los logs.
- Reintenta mientras PostgreSQL termina de levantar.

En un VPS da igual activar el plugin o correr `pnpm db:migrate` en el script de despliegue.

## Serverless: migrar en el build

En Vercel no hay un único "arranque del servidor". Cada instancia de función que se crea (*cold start*) ejecuta los plugins de Nitro. Si el plugin migrara ahí:

1. **Muchas instancias migrarían a la vez.** Con tráfico, varias arrancan en paralelo y compiten por aplicar la misma migración. El migrador de Drizzle no coordina instancias, así que pueden chocar.
2. **Cada cold start sería más lento.** Aunque no haya nada que migrar, cada instancia consultaría la tabla de migraciones antes de responder.
3. **La conexión no sirve.** En runtime la app usa el *transaction pooler*, y las migraciones necesitan una sesión estable (ver la nota siguiente). Por eso existe la variable aparte `MIGRATION_DATABASE_URL`.

   > **Nota: transaction pooler y sesión estable**
   >
   > PostgreSQL crea un proceso por cada conexión, y las conexiones son caras: una base pequeña acepta unas decenas. En serverless, cada instancia abre su propia conexión, y con tráfico pueden ser cientos. Un **pooler** (PgBouncer, Supavisor en Supabase, el de Neon) se pone en medio: recibe muchas conexiones de clientes y las reparte sobre unas pocas conexiones reales a PostgreSQL.
   >
   > Lo que cambia es **cuánto tiempo** te presta una conexión real:
   >
   > - **Transaction pooler** (Supabase, puerto 6543): te presta una conexión real **solo durante una transacción**. Al terminar, la devuelve, y tu siguiente consulta puede caer en otra. Rinde mucho, pero se pierde todo lo que vive en la sesión: *prepared statements*, `SET` de variables, tablas temporales y *advisory locks*. Por eso la app en Vercel se conecta con `prepare: false` (`server/utils/db.ts`).
   > - **Sesión estable** (conexión directa, o el *session pooler* de Supabase en el puerto 5432): mientras tu cliente siga conectado, **todas sus consultas van por la misma conexión real**. Lo que se define en una consulta sigue vigente en la siguiente.
   >
   > Una migración necesita la sesión estable porque es una secuencia de pasos que dependen unos de otros: lee qué migraciones ya se aplicaron, ejecuta varias sentencias DDL dentro de una transacción y registra el resultado. Si cada paso cae en una conexión distinta, puede quedar a medias o fallar.
   >
   > En resumen: el *transaction pooler* es para muchas consultas cortas e independientes (la app), y la sesión estable para un proceso largo y con estado (migraciones, `pg_dump`, `db:studio`).

4. **Los fallos aparecerían tarde.** Una migración rota se descubriría con usuarios ya conectados, como errores 500, en vez de frenar el despliegue.

Por eso en Vercel la migración corre en el **build**: el script `vercel-build` ejecuta `deploy-migrate.ts` antes de `nuxt build`. Corre una sola vez, en un único proceso, con la conexión de sesión (`MIGRATION_DATABASE_URL`), y si falla no se publica nada. Detalles en `docs/deploy-vercel-supabase.md`.

## Escribir migraciones que convivan con el código anterior

En casi todos los entornos hay unos segundos o minutos en los que el código anterior corre sobre el esquema nuevo: entre la migración y el reinicio, o entre el build y la publicación. Para que no falle:

- Agregar es seguro: tablas nuevas, columnas que admiten `NULL` o tienen valor por defecto.
- Borrar o renombrar se hace en dos versiones: primero el código deja de usar la columna, y en la versión siguiente la migración la elimina.
