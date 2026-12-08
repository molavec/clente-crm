/**
 * Desplazamiento horizontal "mano" (como Figma/Miro): mantener Espacio y
 * arrastrar con el mouse mueve el scroll de `target`.
 *
 * - `spaceHeld`: Espacio presionado (el tablero muestra cursor de mano y
 *   debe desactivar su drag & drop para que el arrastre desplace).
 * - `panning`: hay un arrastre en curso.
 * - `overflowing`: el contenido es más ancho que el contenedor.
 */
export function useDragScroll(target: Readonly<Ref<HTMLElement | undefined>>) {
  const spaceHeld = ref(false)
  const panning = ref(false)
  const overflowing = ref(false)

  let startX = 0
  let startScroll = 0
  let moved = false
  let pointerId: number | null = null

  /** No secuestrar Espacio mientras se escribe o hay un diálogo abierto. */
  function isTypingContext() {
    const el = document.activeElement as HTMLElement | null
    if (el?.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return true
    return !!document.querySelector('dialog[open]')
  }

  function reset() {
    spaceHeld.value = false
    panning.value = false
    if (pointerId !== null) target.value?.releasePointerCapture?.(pointerId)
    pointerId = null
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.code !== 'Space' || isTypingContext()) return
    e.preventDefault() // evita que la página haga scroll hacia abajo
    spaceHeld.value = true
  }

  function onKeyup(e: KeyboardEvent) {
    if (e.code === 'Space') reset()
  }

  function onVisibility() {
    if (document.hidden) reset()
  }

  function onPointerDown(e: PointerEvent) {
    const el = target.value
    if (!spaceHeld.value || !el || e.button !== 0) return
    e.preventDefault()
    pointerId = e.pointerId
    el.setPointerCapture(e.pointerId)
    startX = e.clientX
    startScroll = el.scrollLeft
    moved = false
    panning.value = true
  }

  function onPointerMove(e: PointerEvent) {
    const el = target.value
    if (!panning.value || !el || e.pointerId !== pointerId) return
    const dx = e.clientX - startX
    if (Math.abs(dx) > 3) moved = true
    el.scrollLeft = startScroll - dx
  }

  function onPointerUp(e: PointerEvent) {
    if (e.pointerId !== pointerId) return
    target.value?.releasePointerCapture?.(e.pointerId)
    pointerId = null
    panning.value = false
  }

  /** Tras un paneo, el clic que dispara el navegador no debe abrir una tarjeta. */
  function onClickCapture(e: MouseEvent) {
    if (!moved) return
    moved = false
    e.stopPropagation()
    e.preventDefault()
  }

  function updateOverflow() {
    const el = target.value
    overflowing.value = !!el && el.scrollWidth > el.clientWidth + 1
  }

  let resizeObserver: ResizeObserver | undefined
  let mutationObserver: MutationObserver | undefined

  /** Observa el contenedor y sus columnas: cambia con la ventana, las etapas y las contraídas. */
  function observeChildren(el: HTMLElement) {
    resizeObserver?.disconnect()
    resizeObserver = new ResizeObserver(updateOverflow)
    resizeObserver.observe(el)
    Array.from(el.children).forEach((child) => resizeObserver!.observe(child))
  }

  function attach(el: HTMLElement) {
    el.addEventListener('pointerdown', onPointerDown)
    el.addEventListener('pointermove', onPointerMove)
    el.addEventListener('pointerup', onPointerUp)
    el.addEventListener('pointercancel', onPointerUp)
    el.addEventListener('click', onClickCapture, true)
    observeChildren(el)
    mutationObserver = new MutationObserver(() => {
      observeChildren(el)
      updateOverflow()
    })
    mutationObserver.observe(el, { childList: true })
    updateOverflow()
  }

  function detach(el: HTMLElement) {
    el.removeEventListener('pointerdown', onPointerDown)
    el.removeEventListener('pointermove', onPointerMove)
    el.removeEventListener('pointerup', onPointerUp)
    el.removeEventListener('pointercancel', onPointerUp)
    el.removeEventListener('click', onClickCapture, true)
    resizeObserver?.disconnect()
    mutationObserver?.disconnect()
  }

  onMounted(() => {
    window.addEventListener('keydown', onKeydown)
    window.addEventListener('keyup', onKeyup)
    window.addEventListener('blur', reset)
    document.addEventListener('visibilitychange', onVisibility)
  })

  // El elemento puede llegar después del montaje (p. ej. el viewport expuesto por un hijo)
  watch(target, (el, prev) => {
    if (prev) detach(prev)
    if (el) attach(el)
  }, { flush: 'post' })

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', onKeydown)
    window.removeEventListener('keyup', onKeyup)
    window.removeEventListener('blur', reset)
    document.removeEventListener('visibilitychange', onVisibility)
    if (target.value) detach(target.value)
  })

  return { spaceHeld, panning, overflowing }
}
