import curvas from '../../shared/quibar-voz.json' with { type: 'json' }

type Curva = { hz: number, duracion: number, niveles: string, silencios: number[][] }
const voces: Record<string, Curva> = curvas

// Amplitud del MP3 real; el silencio siempre cierra la boca.
export function energiaVoz(url: string, segundo: number) {
  const voz = voces[url]
  if (!voz || !Number.isFinite(segundo) || segundo < 0) return 0
  return parseInt(voz.niveles[Math.floor(segundo * voz.hz)] ?? '0', 16) / 15
}
export function pausaParaPaseo(url: string, inicio: number, fin: number) {
  if (fin - inicio < 24) return undefined
  const pausas = voces[url]?.silencios.filter(([a, b]) => a! > inicio + 9 && b! < fin - 7) ?? []
  const centro = (inicio + fin) / 2
  const pausa = [...pausas].sort((a, b) => Math.abs(a[0]! - centro) - Math.abs(b[0]! - centro))[0]
  return pausa ? { inicio: pausa[0]! + 0.05, fin: pausa[1]! - 0.05 } : undefined
}
const posiciones: Record<number, number[]> = {
  1: [0.08, 0.32, 0.7, 0.86, 0.62, 0.25, 0.5, 0.48],
  2: [0.12, 0.36, 0.68, 0.82, 0.55, 0.2, 0.42, 0.75, 0.48, 0.5],
  3: [0.08, 0.3, 0.55, 0.78, 0.62, 0.3, 0.66, 0.48],
  4: [0.12, 0.4, 0.73, 0.5, 0.22, 0.6, 0.83, 0.35, 0.5]
}
export const posicionPresentador = (estacion: number, etapa: number) => posiciones[estacion]?.[etapa] ?? 0.5
export function gestoPresentador(estacion: number, etapa: number, progreso: number) {
  if ((etapa === 0 && progreso < 0.12) || (etapa === (posiciones[estacion]?.length ?? 0) - 1 && progreso > 0.87)) return 'saludar'
  return progreso > 0.18 && progreso < 0.54 ? 'senalar' : 'explicar'
}
// Cada ciclo recorre 60 unidades: pasos cortos para no cruzar ambas piernas.
// El pie de apoyo retrocede a la velocidad
// del cuerpo; la segunda pierna usa un desfase de medio ciclo.
export function pieCaminando(fase: number) {
  const p = ((fase % 1) + 1) % 1
  if (p <= 0.6) return { x: 18 - p * 60, elevacion: 0, giro: 0 }
  const q = (p - 0.6) / 0.4
  return { x: -18 + 36 * q * q * (3 - 2 * q), elevacion: 12 * Math.sin(q * Math.PI), giro: -12 * Math.sin(q * Math.PI) }
}
export function rodilla(x: number, y: number, pieX: number, pieY: number) {
  const dx = pieX - x, dy = pieY - y
  const distancia = Math.max(0.001, Math.hypot(dx, dy)), largo = Math.min(63.99, distancia)
  const altura = Math.sqrt(32 ** 2 - (largo / 2) ** 2)
  return { x: (x + pieX) / 2 + dy / distancia * altura, y: (y + pieY) / 2 - dx / distancia * altura }
}
