type Vector = { x: number, y: number, z: number, copy: (v: Vector) => Vector, lerp: (v: Vector, alpha: number) => Vector }
type Giro = { angleTo: (q: Giro) => number, copy: (q: Giro) => Giro, normalize: () => Giro, slerp: (q: Giro, alpha: number) => Giro }
type Matriz = { elements: number[], determinant: () => number, fromArray: (m: number[]) => Matriz, decompose: (p: Vector, q: Giro, s: Vector) => Matriz, compose: (p: Vector, q: Giro, s: Vector) => Matriz }
export type MotorSeguimiento = { Matrix4: new () => Matriz, Vector3: new () => Vector, Quaternion: new () => Giro }

export const CONFIG_SEGUIMIENTO = Object.freeze({ filterMinCF: 0.001, filterBeta: 50, warmupTolerance: 3, missTolerance: 8 })
export const TOLERANCIA_PERDIDA_MS = 1200

// Interpolar poses (no los 16 elementos) evita deformar el modelo al suavizar giros.
export function crearSeguimiento(three: MotorSeguimiento) {
  const entrada = new three.Matrix4(), salida = new three.Matrix4()
  const posicion = new three.Vector3(), objetivo = new three.Vector3()
  const giro = new three.Quaternion(), giroObjetivo = new three.Quaternion()
  const escala = new three.Vector3(), escalaObjetivo = new three.Vector3()
  let matriz: number[] | null = null
  let ultimo = -Infinity
  let perdida: number | undefined
  return {
    recibir(valor: number[] | null, ahora: number) {
      if (!valor || valor.length !== 16 || !valor.every(Number.isFinite)) {
        perdida ??= ahora
        return
      }
      entrada.fromArray(valor)
      if (Math.abs(entrada.determinant()) < 1e-6 || Math.abs(valor[15]! - 1) > 0.01) {
        perdida ??= ahora
        return
      }
      entrada.decompose(objetivo, giroObjetivo, escalaObjetivo)
      giroObjetivo.normalize()
      if (!matriz || ahora - ultimo >= TOLERANCIA_PERDIDA_MS) {
        posicion.copy(objetivo)
        giro.copy(giroObjetivo)
        escala.copy(escalaObjetivo)
      } else {
        const distancia = Math.max(1, Math.hypot(objetivo.x, objetivo.y, objetivo.z))
        const movimiento = Math.hypot(objetivo.x - posicion.x, objetivo.y - posicion.y, objetivo.z - posicion.z) / distancia
        const angulo = giro.angleTo(giroObjetivo)
        // Mayor estabilidad en reposo; respuesta rápida al mover deliberadamente el teléfono.
        const rapidez = Math.min(1, Math.max(movimiento / 0.04, angulo / 0.2))
        const alpha = 1 - Math.exp(-Math.max(1, Math.min(100, ahora - ultimo)) / (190 - 130 * rapidez))
        if (movimiento > 0.0012) posicion.lerp(objetivo, alpha)
        if (angulo > 0.004) giro.slerp(giroObjetivo, alpha)
        if (Math.max(Math.abs(escala.x - escalaObjetivo.x), Math.abs(escala.y - escalaObjetivo.y), Math.abs(escala.z - escalaObjetivo.z)) > 0.002) escala.lerp(escalaObjetivo, alpha)
      }
      matriz = [...salida.compose(posicion, giro, escala).elements]
      ultimo = ahora
      perdida = undefined
    },
    leer(ahora: number) {
      const referencia = perdida ?? ultimo
      const vigente = !!matriz && ahora - referencia < TOLERANCIA_PERDIDA_MS
      return { matriz: vigente ? matriz : null, recuperando: vigente && (perdida !== undefined || ahora - ultimo > 250) }
    }
  }
}
