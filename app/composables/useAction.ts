// Acciones de una vista: ejecutar, recargar sus datos y avisar con un toast.

interface RunOptions {
  /** El error vuelve al llamador (p. ej. para que un InlineField siga abierto). */
  rethrow?: boolean
  /** Ignora la acción si ya hay otra en curso (evita dobles clics). Por defecto true. */
  exclusive?: boolean
}

export const useAction = (refresh: () => Promise<unknown>) => {
  const toast = useToast()
  const busy = ref(false)

  const run = async (action: () => Promise<unknown>, ok: string, fail: string, { rethrow = false, exclusive = true }: RunOptions = {}) => {
    if (exclusive && busy.value) return
    busy.value = true
    try {
      await action()
      await refresh()
      toast.success(ok)
    } catch (e) {
      toast.error(getErrorMessage(e, fail))
      if (rethrow) throw e
    } finally {
      busy.value = false
    }
  }

  /** Guardado desde la edición en línea: no exclusivo y relanza el error para que el campo siga abierto. */
  const save = (action: () => Promise<unknown>, ok: string, fail = 'No se pudo guardar') =>
    run(action, ok, fail, { rethrow: true, exclusive: false })

  return { busy, run, save }
}
