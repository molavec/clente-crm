export interface ConfirmOptions {
  title: string
  message?: string
  confirmLabel?: string
  danger?: boolean
}

interface ConfirmState extends ConfirmOptions {
  resolve: (ok: boolean) => void
}

/**
 * Diálogo de confirmación global (lo muestra <AppConfirmDialog> desde el layout).
 * Uso: if (await confirm({ title: '¿Eliminar?' })) { ... }
 */
export function useConfirm() {
  const state = useState<ConfirmState | null>('confirm-dialog', () => null)

  function confirm(options: ConfirmOptions) {
    return new Promise<boolean>((resolve) => {
      state.value = { ...options, resolve }
    })
  }

  function answer(ok: boolean) {
    state.value?.resolve(ok)
    state.value = null
  }

  return { state, confirm, answer }
}
