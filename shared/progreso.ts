type Insignias = Readonly<Record<string, { desafioId: string }>>
const orden = [1, 2, 3, 4] as const

export function tieneInsignia(id: number, desafioId: string | undefined, insignias: Insignias) {
  return !!desafioId && insignias[id]?.desafioId === desafioId
}

export function obtenerSecuencia(insignias: Insignias = {}) {
  const completadas = orden.filter(id => typeof insignias[id]?.desafioId === 'string' && insignias[id]!.desafioId.trim().length > 0)
  const siguiente = orden.find(id => !completadas.includes(id)) ?? null
  return { completadas, siguiente, libre: siguiente === null }
}

export function puedeEntrar(id: number, insignias: Insignias = {}) {
  const { siguiente, libre } = obtenerSecuencia(insignias)
  return Number.isInteger(id) && id >= 1 && id <= 4 && (libre || id === siguiente)
}

export class ErrorSecuencia extends Error {}

export function exigirSecuencia(id: number, insignias: Insignias) {
  if (!puedeEntrar(id, insignias)) {
    throw new ErrorSecuencia(`Continúa en la estación ${obtenerSecuencia(insignias).siguiente}. Completa los cuatro desafíos para navegar libremente.`)
  }
}
