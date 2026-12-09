# Contribuir a Clente CRM

¡Gracias por querer ayudar! Esta guía resume cómo contribuir.

## Antes de empezar

- Para cambios grandes, abre primero un issue y conversemos el enfoque.
- Lee [AGENTS.md](AGENTS.md): ahí están las convenciones del proyecto (estructura de Nuxt 4,
  orden de los bloques en los componentes Vue, composables para fetch, migraciones con Drizzle).

## Flujo de trabajo

1. Haz un fork y crea una rama desde `main`.
2. Instala y levanta el entorno: `pnpm install`, `pnpm db:up`, `pnpm db:migrate`, `pnpm dev`.
3. Usa `pnpm` (no npm ni yarn).
4. Los cambios de esquema van en `server/database/schema.ts` y se aplican con
   `pnpm db:generate` + `pnpm db:migrate`.
5. Comprueba los tipos con `pnpm exec nuxi typecheck`.
6. Abre un pull request explicando qué cambia y por qué. Si toca la interfaz, incluye una captura.

## Acuerdo de contribución (CLA)

Clente CRM es Open Source bajo la licencia AGPLv3. Para que el proyecto pueda sostenerse en el
futuro (por ejemplo, con una versión alojada con funciones PRO), cada contribución requiere
aceptar un **acuerdo de licencia de contribución (CLA)**:

- Conservas los derechos de autor de tu contribución.
- Otorgas al mantenedor del proyecto una licencia para usarla, modificarla y distribuirla, también
  bajo otras licencias (incluidas comerciales).
- Tu contribución seguirá disponible bajo la AGPLv3 en el proyecto libre.

Al abrir tu primer pull request, un bot te pedirá aceptar el CLA con un comentario.

## Conducta

Sé amable y respetuoso. Estamos aquí para construir algo útil juntos.
