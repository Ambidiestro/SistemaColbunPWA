type DatosTarget = { targetImage: { width: number, height: number }, trackingData: unknown, matchingData: unknown }
export type CompiladorTargets = {
  data: DatosTarget[]
  importData: (buffer: ArrayBuffer) => DatosTarget[]
  exportData: () => Uint8Array
}

// Reutiliza el formato y el compilador de la versión instalada de MindAR.
// Un controlador y una cámara para los cuatro QR, también sin conexión.
export function combinarTargets(Compiler: new () => CompiladorTargets, buffers: ArrayBuffer[]) {
  const compilador = new Compiler()
  const datos = buffers.flatMap((buffer) => {
    const targets = compilador.importData(buffer)
    if (targets.length !== 1) throw new Error('Cada estación debe tener un .mind con un único target.')
    return targets
  })
  if (!datos.length) throw new Error('No hay QR preparados para explorar.')
  compilador.data = datos
  return new Uint8Array(compilador.exportData()).buffer
}

export function crearSelectorTarget(espera = 250) {
  let candidato = -1, desde = 0
  return (indice: number, presente: boolean, ahora: number) => {
    if (!presente) {
      if (candidato === indice) candidato = -1
      return false
    }
    if (indice !== candidato) { candidato = indice; desde = ahora }
    return ahora - desde >= espera
  }
}
