<script setup lang="ts">
/**
 * Tutorial: mejoras de UX en el drag & drop de un Kanban.
 *
 * Estado ANTES del fix. En touch (celular/tablet) pasan tres cosas:
 *  1. Al deslizar sobre una tarjeta para hacer scroll, el drag se activa al instante.
 *  2. No hay ninguna señal visual de que la tarjeta fue "tomada".
 *  3. No se ve el límite de la zona donde se puede soltar en otra columna.
 *
 * Archivo auto contenido: solo depende de `vue` y `vue-draggable-plus`.
 */

// #############
// Imports
// #############
import { ref } from 'vue'
import { VueDraggable } from 'vue-draggable-plus'

// #############
// Tipos
// #############
interface Deal {
  id: number
  title: string
  company: string
  value: number
}

interface Stage {
  id: string
  name: string
  color: string
  deals: Deal[]
}

// #############
// Estado reactivo
// #############
// Cada columna es una lista: VueDraggable la modifica en el lugar al arrastrar
const stages = ref<Stage[]>([
  {
    id: 'lead',
    name: 'Prospecto',
    color: '#3b82f6',
    deals: [
      { id: 1, title: 'Rediseño sitio web', company: 'Andes Digital', value: 4500 },
      { id: 2, title: 'Licencias anuales', company: 'Pacífico Logística', value: 12000 },
      { id: 3, title: 'Consultoría SEO', company: 'Café del Puerto', value: 1800 },
      { id: 4, title: 'App de reservas', company: 'Hotel Mirador', value: 9600 },
    ],
  },
  {
    id: 'proposal',
    name: 'Propuesta',
    color: '#f59e0b',
    deals: [
      { id: 5, title: 'Integración ERP', company: 'Metalúrgica Sur', value: 21000 },
      { id: 6, title: 'Soporte mensual', company: 'Clínica Norte', value: 3200 },
    ],
  },
  {
    id: 'won',
    name: 'Ganado',
    color: '#22c55e',
    deals: [
      { id: 7, title: 'Tienda online', company: 'Vinos del Valle', value: 7400 },
    ],
  },
])

// #############
// Funciones
// #############
const formatMoney = (value: number) =>
  new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value)
</script>

<template>
  <!-- Tablero: columnas en fila con scroll horizontal -->
  <div class="board">
    <section v-for="stage in stages" :key="stage.id" class="lane" :style="{ '--stage': stage.color }">
      <header class="lane-head">
        <span class="dot" />
        <h2>{{ stage.name }}</h2>
      </header>

      <!-- Scroll vertical de la columna -->
      <div class="lane-viewport">
        <!--
          Zona de soltar. Mismo `group` en todas las columnas = se puede mover entre ellas.
          ANTES del fix: sin delay, sin clases de "tomada" y sin borde de la zona.
        -->
        <VueDraggable
          v-model="stage.deals"
          group="deals"
          :animation="150"
          ghost-class="ghost"
          class="dropzone"
        >
          <div v-for="deal in stage.deals" :key="deal.id" class="deal-card">
            <h3>{{ deal.title }}</h3>
            <p class="meta">{{ deal.company }}</p>
            <span class="value">{{ formatMoney(deal.value) }}</span>
          </div>
        </VueDraggable>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* Colores del tema (equivalentes a daisyUI: base-100/200/300, base-content, primary) */
.board {
  --color-base-100: #ffffff;
  --color-base-200: #f2f2f3;
  --color-base-300: #e4e4e7;
  --color-base-content: #1f2937;
  --color-primary: #6d28d9;

  display: flex;
  gap: 0.5rem;
  padding: 0.75rem;
  overflow-x: auto;
  background: var(--color-base-200);
  color: var(--color-base-content);
  font-family: system-ui, sans-serif;
}

/* Columna de ancho fijo: si no caben, scroll horizontal */
.lane {
  display: flex;
  flex: 0 0 17.5rem;
  flex-direction: column;
  max-height: calc(100dvh - 1.5rem);
  border-radius: 1rem;
  background: color-mix(in oklab, var(--color-base-300) 45%, transparent);
}

.lane-head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 0.875rem 0.5rem;
}

.dot {
  width: 0.625rem;
  height: 0.625rem;
  border-radius: 9999px;
  background: var(--stage);
}

.lane-head h2 {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 650;
}

.lane-viewport {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 0.25rem 0.625rem 0.75rem;
}

/* Zona de soltar: solo tan alta como su contenido (el problema 3) */
.dropzone {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-height: 5rem;
}

/* Tarjeta de deal */
.deal-card {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.75rem;
  border: 1px solid transparent;
  border-radius: 0.5rem;
  background: var(--color-base-100);
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.06);
  cursor: grab;
}

.deal-card:hover {
  border-color: var(--color-base-300);
}

.deal-card h3 {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 600;
}

.meta {
  margin: 0;
  font-size: 0.75rem;
  opacity: 0.6;
}

.value {
  font-size: 0.75rem;
  font-weight: 650;
}

/* Hueco que queda en la lista mientras se arrastra */
.dropzone :deep(.ghost) {
  opacity: 0.4;
}
</style>
