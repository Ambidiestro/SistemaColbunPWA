export function activarGestos(
  canvas: HTMLCanvasElement,
  controles: { girar: (dx: number, dy: number) => void, acercar: (factor: number) => void },
  signal: AbortSignal,
  activo: () => boolean
) {
  const punteros = new Map<number, { x: number, y: number }>()
  const distancia = () => {
    const [a, b] = [...punteros.values()]
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
  }
  const limpiar = () => {
    for (const id of punteros.keys()) if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
    punteros.clear()
  }
  canvas.style.touchAction = 'none'
  canvas.addEventListener('pointerdown', (event) => {
    if (!activo() || punteros.size >= 2 || (event.pointerType === 'mouse' && event.button !== 0)) return
    punteros.set(event.pointerId, { x: event.clientX, y: event.clientY })
    canvas.setPointerCapture(event.pointerId)
  }, { signal })
  canvas.addEventListener('pointermove', (event) => {
    if (!activo()) {
      limpiar()
      return
    }
    const anterior = punteros.get(event.pointerId)
    if (!anterior) return
    const previa = distancia()
    if (punteros.size === 1) controles.girar(event.clientX - anterior.x, event.clientY - anterior.y)
    anterior.x = event.clientX
    anterior.y = event.clientY
    if (punteros.size === 2 && previa > 0) controles.acercar(distancia() / previa)
  }, { signal })
  for (const nombre of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(nombre, (event) => {
      const id = (event as PointerEvent).pointerId
      punteros.delete(id)
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
    }, { signal })
  }
  canvas.addEventListener('wheel', (event) => {
    if (!activo()) return
    event.preventDefault()
    controles.acercar(Math.exp(-event.deltaY * 0.001))
  }, { signal, passive: false })
  signal.addEventListener('abort', limpiar, { once: true })
}
