export type EstadoVoz = 'sin-audio' | 'cargando' | 'sonando' | 'pausado' | 'finalizado' | 'bloqueado' | 'error'

// El siguiente relato nunca interrumpe el actual. Las flechas sí permiten saltarlo.
export function limiteReproduccion(siguiente: number, duracion: number, voz: EstadoVoz) {
  const pendiente = ['cargando', 'sonando', 'pausado', 'bloqueado'].includes(voz)
  return Math.max(0, Math.min(siguiente, duracion) - (pendiente ? 0.00001 : 0))
}
