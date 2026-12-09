// Carga la configuración general y las preferencias antes de pintar (también en SSR):
// aplica la moneda y el locale a los formatos, y el tema a <html data-theme>.

/** Tema daisyUI de cada modo; "system" no fija ninguno (crm-dark tiene --prefersdark). */
const THEME_BY_MODE = { system: undefined, light: 'crm-light', dark: 'crm-dark' } as const

export default defineNuxtPlugin(async () => {
  await Promise.all([useSettingsLoad(), usePreferencesLoad()])
  const settings = useAppSettings()
  const preferences = useUserPreferences()

  watch(() => settings.value.regional, configureFormats, { immediate: true })

  useHead({ htmlAttrs: { 'data-theme': () => THEME_BY_MODE[preferences.value.appearance.theme] } })
})
