export type LimitesPantalla = { izquierda: number, derecha: number, arriba: number, abajo: number }
export type PuntoInformacion = { x: number, y: number, ancho: number, alto: number, limites: LimitesPantalla, reservaInferior?: number }

// Un único rótulo fuera de la silueta. Si no cabe, la ficha sigue en la cabecera.
export function colocarEtiqueta(p: PuntoInformacion) {
  const ancho = Math.min(168, p.ancho - 24), alto = 44, margen = 12, separacion = 24
  const x = Math.max(margen, Math.min(p.ancho - ancho - margen, p.x - ancho / 2))
  const y = Math.max(112, Math.min(p.alto - alto - margen, p.y - alto / 2))
  const candidatos = [
    { x, y: p.limites.arriba - alto - separacion },
    { x, y: p.limites.abajo + separacion },
    { x: p.limites.izquierda - ancho - separacion, y },
    { x: p.limites.derecha + separacion, y }
  ].filter(c => c.x >= margen && c.x + ancho <= p.ancho - margen && c.y >= 112 && c.y + alto <= p.alto - margen - (p.reservaInferior ?? 0))
  candidatos.sort((a, b) => Math.hypot(a.x + ancho / 2 - p.x, a.y + alto / 2 - p.y) - Math.hypot(b.x + ancho / 2 - p.x, b.y + alto / 2 - p.y))
  const c = candidatos[0]
  return c ? { ...c, ancho, alto, lineaX: Math.max(c.x, Math.min(c.x + ancho, p.x)), lineaY: Math.max(c.y, Math.min(c.y + alto, p.y)) } : null
}
