// Tema daisyUI (claro/oscuro) elegido a mano. Sin elección se sigue la preferencia del
// sistema (crm-dark tiene --prefersdark). Va en cookie para que el SSR ya pinte el tema.

type ThemeName = 'crm-light' | 'crm-dark'

/**
 * Tema elegido (null = el del sistema) y alternancia entre claro y oscuro.
 * Aplica el tema en <html data-theme>: usarlo en un solo lugar (el sidebar del layout).
 */
export const useTheme = () => {
  const theme = useCookie<ThemeName | null>('theme', { default: () => null, maxAge: 60 * 60 * 24 * 365 })

  useHead({ htmlAttrs: { 'data-theme': () => theme.value ?? undefined } })

  const toggle = () => {
    // Sin elección previa, el tema visible es el del sistema
    const current = theme.value ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'crm-dark' : 'crm-light')
    theme.value = current === 'crm-dark' ? 'crm-light' : 'crm-dark'
  }

  return { theme, toggle }
}
