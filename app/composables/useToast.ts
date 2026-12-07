export interface Toast {
  id: number
  type: 'success' | 'error' | 'info' | 'warning'
  message: string
}

let nextId = 0

/** Avisos globales; los muestra <AppToaster> desde el layout. */
export function useToast() {
  const toasts = useState<Toast[]>('toasts', () => [])

  function remove(id: number) {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  function show(message: string, type: Toast['type'] = 'info', ms = 4000) {
    const id = ++nextId
    toasts.value = [...toasts.value, { id, type, message }]
    if (import.meta.client) setTimeout(() => remove(id), ms)
  }

  return {
    toasts,
    remove,
    success: (m: string) => show(m, 'success'),
    error: (m: string) => show(m, 'error', 6000),
    info: (m: string) => show(m, 'info'),
    warning: (m: string) => show(m, 'warning'),
  }
}
