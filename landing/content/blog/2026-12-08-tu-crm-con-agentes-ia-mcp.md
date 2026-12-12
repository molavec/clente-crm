---
title: Tu CRM con agentes IA vía MCP
description: Cómo un asistente puede crear prospectos y registrar notas en Clente CRM usando el Model Context Protocol.
date: 2026-12-08
tags: [IA, MCP]
authors:
  - name: Equipo Clente CRM
---

Clente CRM expone un servidor **MCP** (Model Context Protocol). Cualquier cliente compatible (Claude, editores con agentes, etc.) puede leer tus pipelines y trabajar sobre ellos.

## Qué puede hacer un agente

- Leer los pipelines y sus etapas (recurso `pipeline-stages`).
- Buscar empresas y sus contactos.
- Crear un prospecto con contacto y empresa en una etapa.
- Agregar y leer notas de deals, contactos y empresas.

Las acciones quedan firmadas por el usuario **Agente MCP**, así siempre sabes qué hizo una persona y qué hizo un agente.

## Ejemplo

> "Crea un deal para Acme por 5.000 USD en la etapa Contactado y anota que pidieron demo para el jueves."

El agente consulta las etapas, busca a Acme, crea el deal y agrega la nota.

Más detalles en [Conectar un agente](/docs/usuarios/agentes-ia/conectar-un-agente).
