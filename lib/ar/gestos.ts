export function activarGestos(
  canvas: HTMLCanvasElement,
  controles: { girar: (dx: number, dy: number) => void, acercar: (factor: number) => void, mover: (dx: number, dy: number) => void },
  signal: AbortSignal,
  activo: () => boolean,
  modo: () => 'girar' | 'mover' = () => 'girar',
  tocar?: (x: number, y: number) => void
) {
  const punteros = new Map<number, { x: number, y: number }>()
  let toque: { id: number, x: number, y: number } | undefined
  const distancia = () => {
    const [a, b] = [...punteros.values()]
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
  }
  const centro = () => {
    const puntos = [...punteros.values()]
    return { x: puntos.reduce((s, p) => s + p.x, 0) / puntos.length,
      y: puntos.reduce((s, p) => s + p.y, 0) / puntos.length }
  }
  const desplazar = (dx: number, dy: number) => {
    const rect = canvas.getBoundingClientRect()
    if (rect.width > 0 && rect.height > 0) controles.mover(dx / rect.width, dy / rect.height)
  }
  const limpiar = () => {
    toque = undefined
    for (const id of punteros.keys()) if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
    punteros.clear()
  }
  canvas.style.touchAction = 'none'
  canvas.addEventListener('pointerdown', (event) => {
    if (!activo() || punteros.size >= 2 || (event.pointerType === 'mouse' && event.button !== 0)) return
    punteros.set(event.pointerId, { x: event.clientX, y: event.clientY })
    toque = punteros.size === 1 ? { id: event.pointerId, x: event.clientX, y: event.clientY } : undefined
    canvas.setPointerCapture(event.pointerId)
  }, { signal })
  canvas.addEventListener('pointermove', (event) => {
    if (!activo()) {
      limpiar()
      return
    }
    const anterior = punteros.get(event.pointerId)
    if (!anterior) return
    if (toque && Math.hypot(event.clientX - toque.x, event.clientY - toque.y) > 8) toque = undefined
    const previa = distancia()
    const centroAnterior = centro()
    if (punteros.size === 1) {
      const dx = event.clientX - anterior.x
      const dy = event.clientY - anterior.y
      if (modo() === 'mover' || event.shiftKey) desplazar(dx, dy)
      else controles.girar(dx, dy)
    }
    anterior.x = event.clientX
    anterior.y = event.clientY
    if (punteros.size === 2) {
      const centroNuevo = centro()
      desplazar(centroNuevo.x - centroAnterior.x, centroNuevo.y - centroAnterior.y)
      if (previa > 0) controles.acercar(distancia() / previa)
    }
  }, { signal })
  for (const nombre of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(nombre, (event) => {
      const id = (event as PointerEvent).pointerId
      if (nombre === 'pointerup' && activo() && toque?.id === id) {
        const rect = canvas.getBoundingClientRect()
        if (rect.width && rect.height) tocar?.((toque.x - rect.left) / rect.width * 2 - 1, 1 - (toque.y - rect.top) / rect.height * 2)
      }
      toque = undefined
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
