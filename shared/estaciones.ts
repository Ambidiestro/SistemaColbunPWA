// Catálogo inicial compartido por la PWA offline y la carga inicial de MySQL.
// Sustituir una URL requiere un nombre nuevo y aumentar versionContenido.
export const estaciones = Object.freeze([
  Object.freeze({
    id: 1,
    nombre: 'Estación 1: Ciclo del Agua',
    versionContenido: 1,
    urlGlb: 'https://assets.ambidiestro.dev/ar/pez_secuencia_educativa.glb',
    urlMind: 'https://assets.ambidiestro.dev/ar/targets_estacion1.mind'
  }),
  Object.freeze({
    id: 2,
    nombre: 'Estación 2: Agua, Origen de la Vida',
    versionContenido: 1,
    urlGlb: 'https://assets.ambidiestro.dev/ar/estacion2_evolucion.glb',
    urlMind: 'https://assets.ambidiestro.dev/ar/targets_estacion2.mind'
  }),
  Object.freeze({
    id: 3,
    nombre: 'Estación 3: Los Peces',
    versionContenido: 1,
    urlGlb: 'https://assets.ambidiestro.dev/ar/pez_secuencia_educativa.glb',
    urlMind: 'https://assets.ambidiestro.dev/ar/targets_estacion3.mind'
  }),
  Object.freeze({
    id: 4,
    nombre: 'Estación 4: Los Peces de la Cuenca del BioBío',
    versionContenido: 1,
    urlGlb: 'https://assets.ambidiestro.dev/ar/pez_secuencia_educativa.glb',
    urlMind: 'https://assets.ambidiestro.dev/ar/targets_estacion4.mind'
  })
])

export type EtapaAr = Readonly<{ nombre: string, segundo: number }>
export type PresentacionAr = Readonly<{
  anclaje: 'camara' | 'marcador'
  rotacion: readonly [number, number, number] // Grados X/Y/Z del GLB, antes de los gestos.
  escala: number // Multiplicador del encuadre automático; 1 = tamaño normalizado.
  etapas: readonly EtapaAr[]
  clips?: readonly string[] // Sin selección explícita se usa el primer clip del GLB.
  recursoProvisional?: string
}>

const etapasPez = Object.freeze([
  { nombre: 'Pez solo', segundo: 15 },
  { nombre: 'Rostro', segundo: 45 },
  { nombre: 'Ojos', segundo: 75 },
  { nombre: 'Branquias', segundo: 105 },
  { nombre: 'Aletas', segundo: 135 },
  { nombre: 'Sistema digestivo', segundo: 165 },
  { nombre: 'Sistema óseo', segundo: 195 },
  { nombre: 'Pez solo', segundo: 225 }
].map(etapa => Object.freeze(etapa)))

const etapasEvolucion = Object.freeze([
  { nombre: 'Cámbrico: Invertebrados Marinos (Trilobite)', segundo: 15 },
  { nombre: 'Ordovícico/Silúrico: Evolución de los Peces', segundo: 45 },
  { nombre: 'Devónico/Carbonífero: Conquista de la Tierra', segundo: 75 },
  { nombre: 'Pérmico: Primeros Reptiles (Dimetrodon)', segundo: 105 },
  { nombre: 'Triásico: Dominio del Aire (Pterosaurio)', segundo: 135 },
  { nombre: 'Jurásico: El Apogeo de los Grandes Dinosaurios', segundo: 165 },
  { nombre: 'Cretácico: Impacto y Extinción Masiva', segundo: 195 },
  { nombre: 'Cenozoico: Era de los Mamíferos y el Hombre', segundo: 225 }
].map(etapa => Object.freeze(etapa)))


const presentacion = (opciones: Partial<PresentacionAr> = {}): PresentacionAr => Object.freeze({
  anclaje: 'camara',
  escala: 1,
  ...opciones,
  rotacion: Object.freeze(opciones.rotacion ?? [0, 0, 0]) as readonly [number, number, number],
  etapas: Object.freeze(opciones.etapas ?? []),
  ...(opciones.clips ? { clips: Object.freeze([...opciones.clips]) } : {})
})

// Separado del catálogo persistido: no añade columnas ni modifica el seed de Prisma.
// El modo cámara conserva la exploración estable del prototipo tras reconocer el A4.
// Para seguir físicamente el target usar 'marcador' y calibrar su orientación en terreno.
export const presentaciones: Readonly<Record<number, PresentacionAr>> = Object.freeze({
  1: presentacion({ recursoProvisional: estaciones[0]!.urlGlb }),
  
  2: presentacion({ 
    etapas: etapasEvolucion,
    anclaje: 'camara',          // Cambiamos a marcador para que se fije al papel acrílico
    rotacion: [45, 0, 0],       // 45° en X lo inclina hacia el alumno; 180° en Y lo orienta al frente
    escala: 1.2                   // Le subimos un toque la escala para que luzca imponente como el pez
  }),
  
  3: presentacion({ etapas: etapasPez }),
  4: presentacion({ recursoProvisional: estaciones[3]!.urlGlb })
})
