<script setup lang="ts">
/**
 * Configuración general: un grupo de opciones por página (/settings/<grupo>).
 * Se edita una copia y se guarda el grupo entero con "Guardar". Las opciones
 * marcadas `soon` se ven pero aún no tienen efecto.
 */

// #############
// Composables
// #############
const route = useRoute()
const settingsApi = useSettings()
const settings = useAppSettings()
const preferences = useUserPreferences()
// La respuesta del PATCH ya actualiza la caché: no hace falta recargar
const { busy, run } = useAction(() => Promise.resolve())

definePageMeta({
  validate: (r) => getSettingsGroups(useRuntimeConfig().public.login.enabled).some((g) => g.id === r.params.group),
})

// #############
// Constantes
// #############
const SYSTEM_STAGES = ['Ganado', 'Perdido']

// #############
// Estado reactivo
// #############
// Copias editables; se rehacen al cambiar de grupo o tras guardar
const app = ref<AppSettings>(structuredClone(toRaw(settings.value)))
const prefs = ref<UserPreferences>(structuredClone(toRaw(preferences.value)))
const newLostReason = ref('')

// #############
// Carga de datos
// #############
const { data: pipelines } = await usePipelineList()

// #############
// Computed
// #############
const groupId = computed(() => route.params.group as SettingsGroupId)
const group = computed(() => SETTINGS_GROUPS.find((g) => g.id === groupId.value)!)

/** Datos del grupo abierto: el editado y el guardado. */
const draftGroup = computed(() => group.value.scope === 'user'
  ? prefs.value[groupId.value as UserPreferencesGroup]
  : app.value[groupId.value as AppSettingsGroup])
const savedGroup = computed(() => group.value.scope === 'user'
  ? preferences.value[groupId.value as UserPreferencesGroup]
  : settings.value[groupId.value as AppSettingsGroup])

const dirty = computed(() => JSON.stringify(draftGroup.value) !== JSON.stringify(savedGroup.value))

useHead({ title: () => `Configuración · ${group.value.label}` })

// #############
// Watchers
// #############
watch([groupId, settings, preferences], () => resetDraft())

// #############
// Funciones
// #############
const resetDraft = () => {
  app.value = structuredClone(toRaw(settings.value))
  prefs.value = structuredClone(toRaw(preferences.value))
}

/** Agrega o quita un valor de una lista de casillas. */
const toggleIn = <T,>(list: T[], value: T) => {
  const i = list.indexOf(value)
  if (i === -1) list.push(value)
  else list.splice(i, 1)
}

// #############
// Event handlers
// #############
const handleSave = () => {
  const id = groupId.value
  const action = group.value.scope === 'user'
    ? () => settingsApi.updatePreferences({ [id]: prefs.value[id as UserPreferencesGroup] })
    : () => settingsApi.update({ [id]: app.value[id as AppSettingsGroup] })
  run(action, `${group.value.label}: cambios guardados`, 'No se pudo guardar la configuración')
}

const handleAddStage = () => {
  app.value.deals.defaultStages.push({ name: '', probability: 50 })
}

const handleRemoveStage = (index: number) => {
  app.value.deals.defaultStages.splice(index, 1)
}

const handleAddLostReason = () => {
  const reason = newLostReason.value.trim()
  if (reason && !app.value.deals.lostReasons.includes(reason)) app.value.deals.lostReasons.push(reason)
  newLostReason.value = ''
}
</script>

<template>
  <div class="settings-page">
    <header>
      <p class="text-sm opacity-60">Configuración</p>
      <h1 class="text-2xl font-bold flex items-center gap-2">
        {{ group.label }}
        <span v-if="group.scope === 'user'" class="badge badge-ghost">Personal</span>
      </h1>
      <p class="opacity-70">{{ group.description }}</p>
    </header>

    <!-- Conexiones: fuera del formulario (cada acción se guarda al instante, sin "Guardar") -->
    <SettingsConnections v-if="groupId === 'mcp'" />
    <!-- Mi cuenta: tiene su propio formulario -->
    <SettingsPassword v-if="groupId === 'account'" />

    <form v-else class="settings-form" @submit.prevent="handleSave">
      <!-- Organización -->
      <template v-if="groupId === 'organization'">
        <SettingsSection title="Identidad">
          <SettingsField label="Nombre" hint="Se muestra en el sidebar y en la barra superior.">
            <input v-model="app.organization.name" type="text" class="input w-full" maxlength="60" required>
          </SettingsField>
          <SettingsField label="Logo (URL)" hint="Imagen cuadrada; reemplaza la inicial del riel." soon>
            <input v-model="app.organization.logoUrl" type="url" class="input w-full" placeholder="https://…">
          </SettingsField>
          <SettingsField label="Zona horaria" hint="Para fechas y recordatorios." soon>
            <select v-model="app.organization.timezone" class="select w-full">
              <option v-for="tz in TIMEZONES" :key="tz" :value="tz">{{ tz }}</option>
            </select>
          </SettingsField>
        </SettingsSection>
      </template>

      <!-- Regional -->
      <template v-else-if="groupId === 'regional'">
        <SettingsSection title="Números y fechas">
          <SettingsField label="Moneda" hint="Moneda de los montos de los deals.">
            <select v-model="app.regional.currency" class="select w-full">
              <option v-for="c in CURRENCIES" :key="c.value" :value="c.value">{{ c.label }}</option>
            </select>
          </SettingsField>
          <SettingsField label="Formato regional" hint="Separadores de miles y decimales, y nombres de meses.">
            <select v-model="app.regional.locale" class="select w-full">
              <option v-for="l in LOCALES" :key="l.value" :value="l.value">{{ l.label }}</option>
            </select>
          </SettingsField>
          <SettingsField label="La semana empieza el" hint="Para &quot;Esta semana&quot; y el calendario.">
            <select v-model="app.regional.weekStart" class="select w-full">
              <option v-for="w in WEEK_STARTS" :key="w.value" :value="w.value">{{ w.label }}</option>
            </select>
          </SettingsField>
          <SettingsField label="Formato de fecha" soon>
            <select v-model="app.regional.dateFormat" class="select w-full">
              <option v-for="f in DATE_FORMATS" :key="f.value" :value="f.value">{{ f.label }}</option>
            </select>
          </SettingsField>
        </SettingsSection>
        <SettingsSection title="Idioma">
          <SettingsField label="Idioma de la aplicación" hint="Por ahora la interfaz está solo en español." soon>
            <select v-model="app.regional.language" class="select w-full">
              <option v-for="l in LANGUAGES" :key="l.value" :value="l.value">{{ l.label }}</option>
            </select>
          </SettingsField>
        </SettingsSection>
      </template>

      <!-- Apariencia (personal) -->
      <template v-else-if="groupId === 'appearance'">
        <SettingsSection title="Tema y diseño">
          <SettingsField label="Tema">
            <div class="join">
              <input
                v-for="t in THEME_MODES"
                :key="t.value"
                v-model="prefs.appearance.theme"
                type="radio"
                name="theme"
                class="join-item btn btn-sm"
                :value="t.value"
                :aria-label="t.label"
              >
            </div>
          </SettingsField>
          <SettingsField label="Panel lateral">
            <label class="label">
              <input v-model="prefs.appearance.panelOpenByDefault" type="checkbox" class="toggle toggle-sm toggle-primary">
              Abierto por defecto (mientras no lo abras o cierres a mano)
            </label>
          </SettingsField>
          <SettingsField label="Densidad" hint="Espaciado de tablas y tarjetas." soon>
            <select v-model="prefs.appearance.density" class="select w-full">
              <option v-for="d in DENSITIES" :key="d.value" :value="d.value">{{ d.label }}</option>
            </select>
          </SettingsField>
        </SettingsSection>
        <SettingsSection title="Idioma y zona horaria" description="Vacío: se usan los de la organización.">
          <SettingsField label="Idioma" soon>
            <select v-model="prefs.regional.language" class="select w-full">
              <option :value="null">El de la organización</option>
              <option v-for="l in LANGUAGES" :key="l.value" :value="l.value">{{ l.label }}</option>
            </select>
          </SettingsField>
          <SettingsField label="Zona horaria" soon>
            <select v-model="prefs.regional.timezone" class="select w-full">
              <option :value="null">La de la organización</option>
              <option v-for="tz in TIMEZONES" :key="tz" :value="tz">{{ tz }}</option>
            </select>
          </SettingsField>
        </SettingsSection>
        <SettingsSection title="Deals">
          <SettingsField label="Vista inicial del tablero" soon>
            <select v-model="prefs.deals.defaultView" class="select w-full">
              <option v-for="v in BOARD_VIEWS" :key="v.value" :value="v.value">{{ v.label }}</option>
            </select>
          </SettingsField>
          <SettingsField label="Datos en las tarjetas" soon>
            <div class="checks">
              <label v-for="f in CARD_FIELDS" :key="f.value" class="label">
                <input type="checkbox" class="checkbox checkbox-sm" :checked="prefs.deals.cardFields.includes(f.value)" @change="toggleIn(prefs.deals.cardFields, f.value)">
                {{ f.label }}
              </label>
            </div>
          </SettingsField>
        </SettingsSection>
      </template>

      <!-- Deals y pipelines -->
      <template v-else-if="groupId === 'deals'">
        <SettingsSection title="Tablero">
          <SettingsField label="Pipeline por defecto" hint="El que se abre al entrar a Deals.">
            <select v-model="app.deals.defaultPipelineId" class="select w-full">
              <option :value="null">El primero de la lista</option>
              <option v-for="p in pipelines" :key="p.id" :value="p.id">{{ p.name }}</option>
            </select>
          </SettingsField>
          <SettingsField label="Período inicial" hint="Período del tablero cuando no se elige otro.">
            <select v-model="app.deals.defaultDateRange" class="select w-full">
              <option v-for="r in DEFAULT_DATE_RANGE_OPTIONS" :key="r.key" :value="r.key">{{ r.label }}</option>
            </select>
          </SettingsField>
        </SettingsSection>

        <SettingsSection title="Etapas de un pipeline nuevo" :description="`Etapas abiertas con su probabilidad de cierre. ${SYSTEM_STAGES.join(' y ')} se agregan siempre al final.`">
          <ol class="stages">
            <li v-for="(stage, i) in app.deals.defaultStages" :key="i" class="stage-row">
              <span class="opacity-50 w-5 text-right">{{ i + 1 }}</span>
              <input v-model="stage.name" type="text" class="input input-sm flex-1" placeholder="Nombre de la etapa" maxlength="60" required>
              <label class="input input-sm w-24">
                <input v-model.number="stage.probability" type="number" min="0" max="100" required>
                %
              </label>
              <button
                type="button"
                class="btn btn-ghost btn-square btn-sm text-error"
                :aria-label="`Quitar ${stage.name || 'etapa'}`"
                :disabled="app.deals.defaultStages.length === 1"
                @click="handleRemoveStage(i)"
              >
                <IconTrash />
              </button>
            </li>
            <li v-for="name in SYSTEM_STAGES" :key="name" class="stage-row opacity-50">
              <span class="w-5" />
              <span class="flex-1">{{ name }}</span>
              <span class="badge badge-ghost badge-sm">Cierre</span>
            </li>
          </ol>
          <div>
            <button type="button" class="btn btn-sm btn-ghost" :disabled="app.deals.defaultStages.length >= 12" @click="handleAddStage">
              <IconPlus /> Agregar etapa
            </button>
          </div>
        </SettingsSection>

        <SettingsSection title="Seguimiento">
          <SettingsField label="Marcar como estancado tras" hint="Días sin cambios para resaltar un deal abierto (0 = nunca)." soon>
            <label class="input w-40">
              <input v-model.number="app.deals.staleAfterDays" type="number" min="0" max="365">
              días
            </label>
          </SettingsField>
          <SettingsField label="Cierre estimado obligatorio" soon>
            <label class="label">
              <input v-model="app.deals.requireCloseDate" type="checkbox" class="toggle toggle-sm">
              Pedir la fecha de cierre al crear un deal
            </label>
          </SettingsField>
          <SettingsField label="Motivos de pérdida" hint="Se ofrecen al mover un deal a Perdido." soon>
            <div class="flex flex-wrap gap-1">
              <span v-for="reason in app.deals.lostReasons" :key="reason" class="badge badge-outline">{{ reason }}</span>
            </div>
            <div class="join">
              <input v-model="newLostReason" type="text" class="input input-sm join-item" placeholder="Nuevo motivo" @keydown.enter.prevent="handleAddLostReason">
              <button type="button" class="btn btn-sm join-item" @click="handleAddLostReason">Agregar</button>
            </div>
          </SettingsField>
        </SettingsSection>
      </template>

      <!-- Contactos -->
      <template v-else-if="groupId === 'contacts'">
        <SettingsSection title="Formulario de contactos">
          <SettingsField label="Campos obligatorios" soon>
            <div class="checks">
              <label v-for="f in CONTACT_REQUIRED_FIELDS" :key="f.value" class="label">
                <input type="checkbox" class="checkbox checkbox-sm" :checked="app.contacts.requiredFields.includes(f.value)" @change="toggleIn(app.contacts.requiredFields, f.value)">
                {{ f.label }}
              </label>
            </div>
          </SettingsField>
          <SettingsField label="Detectar duplicados" hint="Avisa al crear un contacto que parece repetido." soon>
            <select v-model="app.contacts.duplicateCheck" class="select w-full">
              <option v-for="d in DUPLICATE_CHECKS" :key="d.value" :value="d.value">{{ d.label }}</option>
            </select>
          </SettingsField>
        </SettingsSection>
      </template>

      <!-- MCP -->
      <template v-else-if="groupId === 'mcp'">
        <SettingsSection title="Acceso de agentes IA" description="Opciones generales de los agentes; las conexiones de cada persona están arriba.">
          <SettingsField label="Servidor MCP" soon>
            <label class="label">
              <input v-model="app.mcp.enabled" type="checkbox" class="toggle toggle-sm">
              Permitir conexiones de agentes
            </label>
          </SettingsField>
          <SettingsField label="Nombre del agente" hint="Autor de las notas y actividades que crean los agentes." soon>
            <input v-model="app.mcp.agentName" type="text" class="input w-full" maxlength="60">
          </SettingsField>
          <SettingsField label="Herramientas permitidas" soon>
            <div class="checks">
              <label v-for="tool in MCP_TOOLS" :key="tool" class="label font-mono text-xs">
                <input type="checkbox" class="checkbox checkbox-sm" :checked="app.mcp.allowedTools.includes(tool)" @change="toggleIn(app.mcp.allowedTools, tool)">
                {{ tool }}
              </label>
            </div>
          </SettingsField>
        </SettingsSection>
      </template>

      <!-- Notificaciones -->
      <template v-else-if="groupId === 'notifications'">
        <SettingsSection title="Correo">
          <SettingsField label="Avisos por correo" soon>
            <label class="label">
              <input v-model="app.notifications.email" type="checkbox" class="toggle toggle-sm">
              Avisar cuando me asignan un deal
            </label>
          </SettingsField>
          <SettingsField label="Resumen de actividad" soon>
            <select v-model="app.notifications.digest" class="select w-full">
              <option v-for="d in DIGESTS" :key="d.value" :value="d.value">{{ d.label }}</option>
            </select>
          </SettingsField>
        </SettingsSection>
      </template>

      <footer class="actions">
        <button type="button" class="btn btn-ghost" :disabled="!dirty || busy" @click="resetDraft">Descartar</button>
        <button type="submit" class="btn btn-primary" :disabled="!dirty || busy">
          <span v-if="busy" class="loading loading-spinner loading-sm" />
          Guardar
        </button>
      </footer>
    </form>
  </div>
</template>

<style scoped>
.settings-page {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  max-width: 48rem;
}

.settings-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.stages {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.stage-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2rem;
}

.checks {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
}

.actions {
  position: sticky;
  bottom: 0;
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  padding: 0.75rem 0;
  background: var(--color-base-200);
}
</style>
