// Configuración general (de la organización) y preferencias del usuario actual.
// Las carga una vez el plugin settings.ts; el resto de la app las lee de la caché compartida.

/** Claves compartidas: el plugin carga y las acciones reemplazan los datos con la respuesta. */
const SETTINGS_KEY = 'settings'
const PREFERENCES_KEY = 'preferences'

/** Carga de la configuración general (solo el plugin). */
export const useSettingsLoad = () =>
  useFetch<AppSettings>('/api/settings', { key: SETTINGS_KEY, default: () => DEFAULT_APP_SETTINGS })

/** Carga de las preferencias del usuario (solo el plugin). */
export const usePreferencesLoad = () =>
  useFetch<UserPreferences>('/api/me/preferences', { key: PREFERENCES_KEY, default: () => DEFAULT_USER_PREFERENCES })

/** Configuración general vigente (con valores por defecto si aún no cargó). */
export const useAppSettings = () => {
  const { data } = useNuxtData<AppSettings>(SETTINGS_KEY)
  return computed(() => data.value ?? DEFAULT_APP_SETTINGS)
}

/** Preferencias vigentes del usuario actual. */
export const useUserPreferences = () => {
  const { data } = useNuxtData<UserPreferences>(PREFERENCES_KEY)
  return computed(() => data.value ?? DEFAULT_USER_PREFERENCES)
}

/** Guardar cambios parciales ({ grupo: { campo: valor } }); la respuesta reemplaza la caché. */
export const useSettings = () => {
  const settings = useNuxtData<AppSettings>(SETTINGS_KEY).data
  const preferences = useNuxtData<UserPreferences>(PREFERENCES_KEY).data

  return {
    update: async (patch: AppSettingsPatch) => {
      settings.value = await $fetch<AppSettings>('/api/settings', { method: 'PATCH', body: patch })
    },
    updatePreferences: async (patch: UserPreferencesPatch) => {
      preferences.value = await $fetch<UserPreferences>('/api/me/preferences', { method: 'PATCH', body: patch })
    },
  }
}
