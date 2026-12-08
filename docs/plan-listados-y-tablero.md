# Plan: listados, vistas y tablero (antes de la Fase 5)

Mejoras de uso pedidas el 2026-12-08, antes de pasar a la Fase 5 (Endurecimiento) de `docs/init-plan.md`.

## Tareas pedidas

| # | Tarea | Fase |
|---|---|---|
| 1 | Filtros en los listados | C |
| 2 | Ordenar por columna | B |
| 3 | Configurar el listado: columnas visibles y su orden | B |
| 4 | Quitar "Accesos" del panel de Deals (repite opciones que ya existen) | A |
| 5 | Vistas en el panel, con "+" para crear; las vistas por defecto no se borran ni se editan | D |
| 6 | Scroll horizontal del tablero arriba | E |
| 7 | Colores de las etapas: degradado de un verde claro al verde de Ganado, según la cantidad de etapas | A |
| 8 | Demos de tablero que aprovechen mejor el ancho, y scrolls menos invasivos (línea verde que aparece y se desvanece sin mover el contenido) | E, F |

## Decisiones

- **"Vista" y "filtro" son niveles distintos del mismo concepto.** Un *filtro* es una condición (`Valor ≥ 10 M`, `Sin empresa`). Una *vista* es un conjunto de filtros con nombre, guardado y accesible desde el panel. En la interfaz se usa **Vistas** en el panel y **Filtros** en la barra del listado; "Guardar como vista" une ambos.
- **Vistas por defecto en código** (`shared/utils/views.ts`), no en la base. Así no se pueden borrar ni editar, y cambian con el código. Las vistas creadas por el usuario van en la tabla `saved_views` (por usuario, vía `getCurrentUser()`), y se pueden renombrar, editar y borrar.
- **Filtros en el cliente.** Los listados ya cargan todas las filas (mini CRM), así que filtrar y ordenar en el navegador es inmediato y no exige cambios en la API. Si los volúmenes crecen, el mismo modelo de filtros se puede traducir a SQL en `crm.service.ts`.
- **La vista activa vive en la URL** (`?view=<id>`), igual que el deal abierto: se comparte el link y "atrás" funciona. Los filtros sueltos (sin guardar) son estado de la página.
- **Columnas y orden del listado en cookie** (por tabla), para que el SSR ya pinte la configuración elegida sin parpadeo. Es preferencia de interfaz, no dato del CRM.
- **Scroll superpuesto** (`AppScrollArea`): se oculta la barra nativa y se dibuja una línea fina en `primary`, posicionada en absoluto (no ocupa espacio ni mueve el contenido). Aparece al desplazar o al pasar el mouse y se desvanece lento. Se puede arrastrar. En el tablero, la horizontal va arriba.
- **Colores de etapas calculados** (`stageColor()`): las etapas abiertas van de un verde claro (mezcla de `--color-success` con blanco) al verde de Ganado, repartidas según cuántas haya. Perdido sigue en rojo. Se calcula con `color-mix`, así sigue el tema claro/oscuro.

## Fases

### Fase A: Ajustes rápidos (tareas 4 y 7)

- Quitar la sección "Accesos" del panel de Deals.
- `stageColor(index, openCount, outcome)` en `shared/utils/deal-options.ts` y usarlo en: borde de las columnas del tablero, barra de etapas (`DealStageBar`), badges de etapa (lista de deals, fichas) y la configuración del pipeline.

**Hecho cuando:** un pipeline con 5 etapas abiertas muestra 5 verdes de claro a oscuro, y Ganado es el más intenso.

### Fase B: Tabla de datos (tareas 2 y 3)

- Componente `AppDataTable`: columnas declaradas (clave, título, valor para ordenar, alineación, visible por defecto), slots por celda, orden al hacer clic en el encabezado (asc → desc → sin orden), y menú **Columnas** para mostrar u ocultar y reordenar (arrastrar con `vue-draggable-plus`).
- Preferencias por tabla en cookie (`useTablePrefs(key)`): columnas visibles, orden de columnas y orden de filas.
- Usarlo en Contactos, Empresas y la vista Lista de Deals. Sumar columnas útiles que hoy no se ven (cargo, tamaño, probabilidad, cierre, responsable, origen, creado…), ocultas por defecto si sobran.

**Hecho cuando:** en Contactos se oculta "Teléfono", se mueve "Empresa" al inicio, se ordena por "Deals", y al recargar sigue igual.

### Fase C: Filtros (tarea 1)

- Modelo de filtros (`shared/utils/filters.ts`): `{ field, op, value }` y campos por recurso (deals, contactos, empresas) con su tipo (texto, número, fecha, opción, sí/no) y operadores.
- `AppFilterBar`: búsqueda + chips de filtros + "+ Filtro" (campo → operador → valor). Cada chip se edita o se quita.
- Aplicar en Contactos, Empresas y Deals (tablero y lista). En el tablero, tras mover una tarjeta con filtros activos se recarga el tablero.

**Hecho cuando:** en Deals, "Valor ≥ 10.000.000" deja solo esos deals en el tablero y en la lista.

### Fase D: Vistas (tarea 5)

- Tabla `saved_views` (usuario, recurso, nombre, filtros en JSON, orden) + migración.
- Servicio y API: `GET/POST /api/views`, `PATCH/DELETE /api/views/:id`. `GET /api/me` para filtros como "Mis deals".
- Vistas por defecto por recurso (no editables): Deals → Todos, Mis deals, Cierran este mes, Vencidos, Sin actividad 7 días. Contactos → Todos, Agregados esta semana, Sin empresa. Empresas → Todas, Con deals, Sin contactos.
- Panel: sección **Vistas** con "+" (diálogo: nombre + filtros). Las vistas propias tienen menú para editar y borrar.
- Listados: `?view=<id>` aplica la vista; "Guardar como vista" con los filtros actuales.

**Hecho cuando:** se crea "Grandes" (Valor ≥ 50 M) desde el panel, aparece en Deals y filtra; "Todos" no se puede borrar.

### Fase E: Scroll del tablero (tareas 6 y 8, parte scroll)

- `AppScrollArea` (eje x/y, barra arriba o abajo) con la línea `primary` superpuesta y desvanecimiento lento.
- Tablero: scroll horizontal con barra arriba; columnas con scroll vertical superpuesto. Compatible con el paneo con Espacio y el auto-scroll del drag & drop.

**Hecho cuando:** el tablero no muestra barras nativas; al desplazar aparece una línea verde arriba que se desvanece sola.

### Fase F: Demos del tablero (tarea 8, parte diseño)

- `/demo/pipeline` con variantes que aprovechan mejor el ancho:
  - **Compacta:** columnas sin fondo, separadas por líneas, menos padding.
  - **Carriles:** columnas de ancho fijo y el tablero a todo el ancho de la pantalla.
  - **Enfocada:** las etapas cerradas y vacías se contraen a una franja vertical y las abiertas ganan ancho.
- Usan `AppScrollArea` y los colores de etapa de la Fase A.

**Hecho cuando:** las tres variantes se ven en `/demo/pipeline` con tarjetas más anchas que el tablero actual.

## Verificación de cada fase

- `nuxi typecheck` sin errores.
- Páginas afectadas responden 200 en el servidor de desarrollo.
- Comprobaciones en navegador headless (Chrome por CDP) de lo visible: colores, filtros, columnas, scroll.

## Estado

Estado al 2026-12-08:

| Fase | Estado | Notas |
|---|---|---|
| A | ✅ | `stageColors()` / `stageBadgeStyle()` en `shared/utils/stage-colors.ts`. Columnas, barra de etapas, badges (lista, ficha y panel del deal) y configuración del pipeline. En las fichas de contacto y empresa los badges siguen con el color por cierre (no tienen la lista de etapas). |
| B | ✅ | `AppDataTable` + `useTablePrefs` (cookie `table-<listado>`). Nuevas columnas: cargo (contactos); tamaño, email y teléfono (empresas); probabilidad, cierre, responsable, origen, etiquetas, creado y actualizado (deals). |
| C | ✅ | `shared/utils/filters.ts`, `AppFilterBar`, `AppListToolbar`, `useListFilters`. Contactos, Empresas y Deals (tablero y lista). |
| D | ✅ | Tabla `saved_views` (migración `0012`), `/api/views`, `/api/me`, `shared/utils/views.ts`, `AppViewDialog`, sección Vistas del panel. Etapa se filtra por nombre (sirve en todos los pipelines). |
| E | ✅ | `AppScrollArea` en el tablero (horizontal arriba) y en cada columna. |
| F | ✅ | `/demo/pipeline` con Compacta, Carriles y Enfocada. Elegida **Carriles** para `DealKanban` (a todo el ancho, carriles de 17,5rem), más las franjas contraídas de Enfocada sin repartir el ancho: Ganado, Perdido y las vacías al cargar empiezan contraídas; clic las abre o cierra (cookie `board-collapsed`) y se les pueden soltar deals. |

### Pendiente o a decidir

- Las vistas guardan solo filtros; columnas y orden siguen siendo preferencia de cada listado.
- Contadores por vista en el panel (cuántos resultados tiene cada una): requieren cargar los listados en el sidebar.
- "Sin cambios en 7 días" usa `updatedAt` del deal (no las notas).
