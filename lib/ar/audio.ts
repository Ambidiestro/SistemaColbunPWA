export type TramoAudio = { inicio?: number, fin?: number }

export function inicioTramo(tramo?: TramoAudio) {
  return tramo?.inicio ?? 0
}
export function tiempoRelativo(tiempo: number, tramo?: TramoAudio) {
  const inicio = inicioTramo(tramo)
  return Math.max(0, Math.min(tiempo, tramo?.fin ?? Infinity) - inicio)
}
export function terminoTramo(tiempo: number, tramo?: TramoAudio) {
  return tramo?.fin !== undefined && tiempo >= tramo.fin
}
