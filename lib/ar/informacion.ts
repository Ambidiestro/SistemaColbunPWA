type Vector = {
  x: number
  y: number
  z: number
  copy: (otro: Vector) => Vector
  applyMatrix4: (matriz: unknown) => Vector
  project: (camara: unknown) => Vector
}
type Nodo = {
  name: string
  visible: boolean
  parent: Nodo | null
  matrixWorld: { determinant: () => number }
  traverse: (visitar: (nodo: Nodo) => void) => void
  updateWorldMatrix: (padres: boolean, hijos: boolean) => void
  worldToLocal: (punto: Vector) => Vector
}
export type MotorInformacion = {
  Vector3: new () => Vector
  Box3: new () => { setFromObject: (nodo: Nodo) => { isEmpty: () => boolean, getCenter: (punto: Vector) => Vector } }
}
const normalizar = (nombre: string) => nombre.normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^a-z0-9]/giu, '').toLowerCase()
const raices = ['', 'CUENCA_RAIZ', 'ESTACION2_RAIZ', 'PEZ_RAIZ', 'FAUNA_CHILENA_RAIZ']
const anclas: Record<number, string[]> = {
  1: ['Paisaje_Fijo', 'Cinta_Evaporacion_Ascenso', 'Nube_Condensacion', 'Nube_Condensacion', 'Nube_Granizo', 'Subsuelo_Poroso', 'Subsuelo_Poroso', 'Paisaje_Fijo'],
  2: ['01_Cambrico_Geometria', 'Pez mandibulado', '03_Devonico_Carbonifero_Geometria', 'Vela_Dorsal', 'Podio_Elevable', '06_Jurasico_Geometria', '07_Cretacico_Geometria', '08_Cenozoico_Geometria'],
  3: ['Pez · 01 · Cuerpo y abertura', 'Pez · 06 · Cabeza y ojos', 'Pez · 06 · Cabeza y ojos', 'Pez · 04 · Branquias', 'Pez · Dorsal anterior espinosa', 'Pez · Estomago · saco curvado y piloro', 'Pez · 03 · Esqueleto', 'Pez · 01 · Cuerpo y abertura']
}

function esCartel(estacion: number, nombre: string) {
  if (estacion === 1) return /^rotulo/u.test(nombre)
  if (estacion === 2) return /^0[1-8].*(panel|conector)$/u.test(nombre)
  if (estacion === 3) return /^(02elrostro|03ojos|04branquias|05aletas|06sistemadigestivo|07sistemaoseo)$/u.test(nombre)
  return estacion === 4 && /^(cientifico|fichafondo|fichatexto|medida|nombre|orden|introducida)\d/u.test(nombre)
}

// Se mantienen nodos y pistas de animación. Solo se ocultan carteles conocidos.
// Los modelos nuevos sin estos nombres conservan su contenido original.
export function prepararInformacion(three: MotorInformacion, modelo: unknown, estacion: number) {
  const raiz = modelo as Nodo
  const nodos: Nodo[] = []
  raiz.traverse(nodo => nodos.push(nodo))
  const reconocida = nodos.some(nodo => normalizar(nodo.name) === normalizar(raices[estacion] ?? ''))
  const ocultos = reconocida ? nodos.filter(nodo => esCartel(estacion, normalizar(nodo.name))) : []
  const visibilidad = ocultos.map(nodo => nodo.visible)
  ocultos.forEach((nodo) => {
    nodo.visible = false
  })
  const punto = new three.Vector3()
  const local = new three.Vector3()
  let ancla: Nodo | undefined
  let seleccion = -1
  let centroListo = false
  return {
    cartelesOcultos: ocultos.length,
    posicion(etapa: number, camara: unknown, ancho: number, alto: number) {
      if (!reconocida || ancho <= 0 || alto <= 0) return null
      if (etapa !== seleccion) {
        seleccion = etapa
        centroListo = false
        const nombre = anclas[estacion]?.[etapa]
        ancla = estacion === 4
          ? nodos.find(n => normalizar(n.name).startsWith(`pez${String(etapa + 1).padStart(2, '0')}`))
          : nodos.find(n => nombre && normalizar(n.name) === normalizar(nombre))
      }
      if (!ancla) return null
      raiz.updateWorldMatrix(true, true)
      for (let n: Nodo | null = ancla; n; n = n.parent) if (!n.visible) return null
      if (Math.abs(ancla.matrixWorld.determinant()) < 1e-12) return null
      if (!centroListo) {
        const caja = new three.Box3().setFromObject(ancla)
        if (caja.isEmpty()) return null
        ancla.worldToLocal(caja.getCenter(local))
        centroListo = true
      }
      ;(camara as { updateWorldMatrix: (padres: boolean, hijos: boolean) => void }).updateWorldMatrix(true, false)
      punto.copy(local).applyMatrix4(ancla.matrixWorld).project(camara)
      if (![punto.x, punto.y, punto.z].every(Number.isFinite) || Math.abs(punto.x) > 1 || Math.abs(punto.y) > 1 || Math.abs(punto.z) > 1) return null
      const x = (punto.x + 1) * ancho / 2
      const y = (1 - punto.y) * alto / 2
      // Evita botones cortados por los bordes. Info sigue disponible en los controles.
      return x >= 24 && x <= ancho - 24 && y >= 24 && y <= alto - 24 ? { x, y } : null
    },
    liberar() {
      ocultos.forEach((nodo, i) => {
        nodo.visible = visibilidad[i]!
      })
    }
  }
}
