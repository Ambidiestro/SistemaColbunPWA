export function duracionLectura(texto: string) {
  return Math.max(12, texto.trim().split(/\s+/u).filter(Boolean).length / 2.3 + 3)
}

export function progresoLectura(segundos: number, duracion: number) {
  if (!Number.isFinite(segundos) || !Number.isFinite(duracion) || duracion <= 0) return 0
  return Math.min(1, Math.max(0, segundos / duracion))
}

export function posicionLectura(progreso: number, altoVentana: number, altoTexto: number) {
  const p = progresoLectura(progreso, 1)
  // La primera línea asoma al empezar; al terminar el texto sale por arriba.
  return Math.max(0, altoVentana - 65) * (1 - p) - Math.max(0, altoTexto) * p
}
