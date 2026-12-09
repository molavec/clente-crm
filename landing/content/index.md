---
title: nuxtcrm
description: Un CRM simple y autoalojado, hecho con Nuxt.
seo:
  title: Un CRM simple, hecho con Nuxt
  description: Tablero Kanban, listas con vistas guardadas y agentes IA vía MCP. Autoalojado con PostgreSQL.
---

::u-page-hero
#title
Un CRM simple, hecho con [Nuxt]{.text-primary}

#description
Tablero en carriles, listas con filtros y vistas guardadas, y agentes IA vía MCP. Autoalojado, con tus datos en tu PostgreSQL.

#links
  :::u-button
  ---
  size: xl
  to: /docs/primeros-pasos/introduccion
  trailing-icon: i-lucide-arrow-right
  ---
  Empezar
  :::

  :::u-button
  ---
  color: neutral
  icon: i-simple-icons-github
  size: xl
  to: https://github.com/molavec/nuxt-crm
  target: _blank
  variant: outline
  ---
  Ver en GitHub
  :::
::

<!-- TODO captura: /images/tablero.png -->

::u-page-section
#title
Todo lo que un equipo pequeño necesita

#features
  :::u-page-feature
  ---
  icon: i-lucide-kanban
  ---
  #title
  Tablero en carriles

  #description
  Arrastra deals entre etapas, contrae las que no usas y mira los KPIs del pipeline de un vistazo.
  :::

  :::u-page-feature
  ---
  icon: i-lucide-list-filter
  ---
  #title
  Listas con vistas

  #description
  Filtros en línea, orden, columnas y vistas guardadas para deals, contactos y empresas.
  :::

  :::u-page-feature
  ---
  icon: i-lucide-id-card
  ---
  #title
  Fichas completas

  #description
  Deal, contacto y empresa con sus notas, relaciones y edición en línea.
  :::

  :::u-page-feature
  ---
  icon: i-lucide-percent
  ---
  #title
  Probabilidad por etapa

  #description
  Cada etapa define la probabilidad de cierre; puedes ajustarla a mano en cada deal.
  :::

  :::u-page-feature
  ---
  icon: i-lucide-bot
  ---
  #title
  Agentes IA vía MCP

  #description
  Conecta tu asistente para crear prospectos, buscar empresas y registrar notas.
  :::

  :::u-page-feature
  ---
  icon: i-lucide-server
  ---
  #title
  Autoalojado

  #description
  Nuxt + PostgreSQL. Lo instalas en tu servidor y los datos son tuyos.
  :::
::

::u-page-section
---
orientation: horizontal
---
#title
Abre un deal sin perder el tablero

#description
El panel lateral muestra el deal, su etapa y sus notas. Si necesitas más, ábrelo en su ficha completa.

<!-- TODO captura: /images/drawer.png -->
::

::u-page-section
#title
Del blog

#links
  :::u-button
  ---
  to: /blog
  variant: subtle
  trailing-icon: i-lucide-arrow-right
  ---
  Ver todos los posts
  :::

#features
  :::u-page-card
  ---
  to: /blog/2026-12-08-tu-crm-con-agentes-ia-mcp
  icon: i-lucide-bot
  ---
  #title
  Tu CRM con agentes IA vía MCP

  #description
  Cómo un asistente puede crear prospectos y registrar notas en nuxtcrm.
  :::

  :::u-page-card
  ---
  to: /blog/2026-12-01-presentamos-nuxtcrm
  icon: i-lucide-megaphone
  ---
  #title
  Presentamos nuxtcrm

  #description
  Un CRM pequeño, rápido y autoalojado para equipos que no necesitan un monstruo.
  :::
::

::u-page-section
  :::u-page-c-t-a
  ---
  title: Instálalo en 5 minutos
  description: Clona el repo, levanta PostgreSQL con Docker y listo.
  variant: subtle
  links:
    - label: Guía de instalación
      to: /docs/primeros-pasos/instalacion
      trailingIcon: i-lucide-arrow-right
  ---
  :::
::
