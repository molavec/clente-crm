/**
 * Panel del sidebar abierto o cerrado. En cookie para que el SSR ya lo pinte así;
 * sin cookie, se usa la preferencia appearance.panelOpenByDefault.
 */
export const useSidebarPanel = () => {
  const preferences = useUserPreferences()
  return useCookie<boolean>('sidebar-panel', {
    default: () => preferences.value.appearance.panelOpenByDefault,
    maxAge: 60 * 60 * 24 * 365,
  })
}
