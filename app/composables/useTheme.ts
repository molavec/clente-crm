// Tema claro/oscuro: es una preferencia del usuario (appearance.theme). El plugin
// settings.ts lo aplica en <html data-theme>; sin elección se sigue el del sistema.

/** Alterna entre claro y oscuro y lo guarda en las preferencias. */
export const useTheme = () => {
  const preferences = useUserPreferences()
  const { updatePreferences } = useSettings()
  const toast = useToast()

  const toggle = async () => {
    const mode = preferences.value.appearance.theme
    // Sin elección previa, el tema visible es el del sistema
    const current = mode === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : mode
    try {
      await updatePreferences({ appearance: { theme: current === 'dark' ? 'light' : 'dark' } })
    } catch (e) {
      toast.error(getErrorMessage(e, 'No se pudo cambiar el tema'))
    }
  }

  return { toggle }
}
