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

// Gestos ilustrados, no visemas fonéticos: el reloj del audio dirige la secuencia.
export function fotogramaQuibar(segundos: number, activo: boolean, reducirMovimiento = false) {
  if (!activo || reducirMovimiento || !Number.isFinite(segundos) || segundos < 0) return 0
  if (segundos % 4.8 > 4.6) return 3 // Parpadeo breve.
  return [0, 1, 0, 2, 1, 0][Math.floor(segundos * 6) % 6]!
}
