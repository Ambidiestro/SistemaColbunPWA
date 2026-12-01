import type { PuntoInformacion } from './etiquetas'

type Vector = {
  x: number
  y: number
  z: number
  set: (x: number, y: number, z: number) => Vector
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
  traverseVisible: (visitar: (nodo: Nodo) => void) => void
  updateWorldMatrix: (padres: boolean, hijos: boolean) => void
  worldToLocal: (punto: Vector) => Vector
  isMesh?: boolean
  isSkinnedMesh?: boolean
  boundingBox?: { min: Vector, max: Vector } | null
  computeBoundingBox?: () => void
  skeleton?: { update: () => void }
  geometry?: { boundingBox: { min: Vector, max: Vector } | null, computeBoundingBox: () => void }
  material?: Material | Material[]
}
type Material = { clone: () => Material, dispose: () => void, color?: { lerp: (color: unknown, cantidad: number) => void } }
export type MotorInformacion = {
  Vector3: new () => Vector
  Box3: new () => { setFromObject: (nodo: Nodo) => { isEmpty: () => boolean, getCenter: (punto: Vector) => Vector } }
  Color: new (color: string) => unknown
  Raycaster: new () => { setFromCamera: (punto: { x: number, y: number }, camara: unknown) => void, intersectObject: (nodo: Nodo, recursivo: boolean) => { object: Nodo }[] }
}
const normalizar = (nombre: string) => nombre.normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^a-z0-9]/giu, '').toLowerCase()
const raices = ['', 'CUENCA_RAIZ', 'ESTACION2_RAIZ', 'PEZ_RAIZ', 'FAUNA_CHILENA_RAIZ']
const anclas: Record<number, string[]> = {
  1: ['Paisaje_Fijo', 'Cinta_Evaporacion_Ascenso', 'Nube_Condensacion', 'Nube_Condensacion', 'Nube_Granizo', 'Subsuelo_Poroso', 'Subsuelo_Poroso', 'Paisaje_Fijo'],
  2: ['Trilobite', 'Vertebrado marino primitivo', 'Pez', 'Tetrápodo temprano', 'Dimetrodon', 'Cuadrúpedo terrestre', 'Pterosaurio', 'Tricerátops', 'Estegosaurio', 'Humano moderno'],
  3: ['Pez · 01 · Cuerpo y abertura', 'Pez · 06 · Cabeza y ojos', 'Pez · 06 · Cabeza y ojos', 'Pez · 04 · Branquias', 'Pez · 02 · Aletas y radios', 'Pez · 05 · Órganos internos', 'Pez · 03 · Esqueleto', 'Pez · 01 · Cuerpo y abertura']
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
  const reconocida = (estacion === 2 && nodos.some(n => normalizar(n.name) === 'trilobite')) || nodos.some(nodo => normalizar(nodo.name) === normalizar(raices[estacion] ?? ''))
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
  let limitesLocales: { min: number[], max: number[] } | undefined
  const esquina = new three.Vector3()
  const rayo = new three.Raycaster()
  const materiales = new Map<Nodo, Material | Material[]>()
  const quitarResaltado = () => {
    materiales.forEach((original, nodo) => {
      const copias = Array.isArray(nodo.material) ? nodo.material : [nodo.material]
      copias.forEach(m => m?.dispose())
      nodo.material = original
    })
    materiales.clear()
  }
  return {
    cartelesOcultos: ocultos.length,
    quitarResaltado,
    resaltar() {
      quitarResaltado()
      ancla?.traverseVisible((nodo) => {
        if (!nodo.isMesh || !nodo.material) return
        materiales.set(nodo, nodo.material)
        const colorear = (material: Material) => {
          const copia = material.clone()
          copia.color?.lerp(new three.Color('#47e9ff'), 0.55)
          return copia
        }
        nodo.material = Array.isArray(nodo.material) ? nodo.material.map(colorear) : colorear(nodo.material)
      })
      return materiales.size > 0
    },
    contiene(x: number, y: number, camara: unknown) {
      if (!ancla || !centroListo) return false
      for (let n: Nodo | null = ancla; n; n = n.parent) if (!n.visible || Math.abs(n.matrixWorld.determinant()) < 1e-12) return false
      rayo.setFromCamera({ x, y }, camara)
      return rayo.intersectObject(ancla, true).some((hit) => {
        for (let n: Nodo | null = hit.object; n; n = n.parent) if (!n.visible) return false
        return true
      })
    },
    posicion(etapa: number, camara: unknown, ancho: number, alto: number): PuntoInformacion | null {
      if (!reconocida || ancho <= 0 || alto <= 0) return null
      if (etapa !== seleccion) {
        seleccion = etapa
        centroListo = false
        limitesLocales = undefined
        quitarResaltado()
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
        // Caja local de geometría visible, excluyendo carteles y etapas todavía ocultas.
        const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]
        raiz.traverseVisible((nodo) => {
          if (!nodo.isMesh || !nodo.geometry || Math.abs(nodo.matrixWorld.determinant()) < 1e-10) return
          if (nodo.isSkinnedMesh) {
            nodo.skeleton?.update()
            nodo.computeBoundingBox?.()
          } else nodo.geometry.computeBoundingBox()
          const b = nodo.isSkinnedMesh ? nodo.boundingBox : nodo.geometry.boundingBox
          if (!b) return
          for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) {
            raiz.worldToLocal(esquina.set(x, y, z).applyMatrix4(nodo.matrixWorld))
            ;[esquina.x, esquina.y, esquina.z].forEach((v, i) => {
              min[i] = Math.min(min[i]!, v)
              max[i] = Math.max(max[i]!, v)
            })
          }
        })
        if (min.every(Number.isFinite)) limitesLocales = { min, max }
      }
      ;(camara as { updateWorldMatrix: (padres: boolean, hijos: boolean) => void }).updateWorldMatrix(true, false)
      punto.copy(local).applyMatrix4(ancla.matrixWorld).project(camara)
      if (![punto.x, punto.y, punto.z].every(Number.isFinite) || Math.abs(punto.x) > 1 || Math.abs(punto.y) > 1 || Math.abs(punto.z) > 1) return null
      const x = (punto.x + 1) * ancho / 2
      const y = (1 - punto.y) * alto / 2
      if (!limitesLocales) return null
      const limites = { izquierda: Infinity, derecha: -Infinity, arriba: Infinity, abajo: -Infinity }
      const { min, max } = limitesLocales
      for (const a of [min[0]!, max[0]!]) for (const b of [min[1]!, max[1]!]) for (const c of [min[2]!, max[2]!]) {
        esquina.set(a, b, c).applyMatrix4(raiz.matrixWorld).project(camara)
        if (esquina.z < -1 || esquina.z > 1) return null
        const sx = (esquina.x + 1) * ancho / 2, sy = (1 - esquina.y) * alto / 2
        limites.izquierda = Math.min(limites.izquierda, sx)
        limites.derecha = Math.max(limites.derecha, sx)
        limites.arriba = Math.min(limites.arriba, sy)
        limites.abajo = Math.max(limites.abajo, sy)
      }
      return { x, y, ancho, alto, limites }
    },
    liberar() {
      quitarResaltado()
      ocultos.forEach((nodo, i) => {
        nodo.visible = visibilidad[i]!
      })
    }
  }
}
