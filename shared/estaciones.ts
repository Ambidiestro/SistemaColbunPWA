// Catálogo inicial compartido por la PWA offline y la carga inicial de MySQL.
// Sustituir una URL requiere un nombre nuevo y aumentar versionContenido.
export const estaciones = Object.freeze([
  Object.freeze({
    id: 1,
    nombre: 'Estación 1: Ciclo del Agua',
    versionContenido: 2,
    urlGlb: 'https://assets.ambidiestro.dev/ar/Ciclo_del_agua_E1.glb',
    urlMind: 'https://assets.ambidiestro.dev/ar/targets_estacion1_qr.mind'
  }),
  Object.freeze({
    id: 2,
    nombre: 'Estación 2: Agua, Origen de la Vida',
    versionContenido: 5,
    urlGlb: 'https://assets.ambidiestro.dev/ar/Estacion_evolutiva_E2.glb',
    urlMind: 'https://assets.ambidiestro.dev/ar/targets_estacion2_qr.mind'
  }),
  Object.freeze({
    id: 3,
    nombre: 'Estación 3: Los Peces',
    versionContenido: 3,
    urlGlb: 'https://assets.ambidiestro.dev/ar/Pez_E3.glb',
    urlMind: 'https://assets.ambidiestro.dev/ar/targets_estacion3_qr.mind'
  }),
  Object.freeze({
    id: 4,
    nombre: 'Estación 4: Los Peces de la Cuenca del BioBío',
    versionContenido: 2,
    urlGlb: 'https://assets.ambidiestro.dev/ar/Peces_E4.glb',
    urlMind: 'https://assets.ambidiestro.dev/ar/targets_estacion4_qr.mind'
  })
])

export type EtapaAr = Readonly<{ nombre: string, segundo: number, espera?: number }>
export type PresentacionAr = Readonly<{
  anclaje: 'camara' | 'marcador'
  rotacion: readonly [number, number, number] // Grados X/Y/Z del GLB, antes de los gestos.
  escala: number // Multiplicador del encuadre automático; 1 = tamaño normalizado.
  etapas: readonly EtapaAr[]
  clips?: readonly string[] // Sin selección explícita se usa el primer clip del GLB.
  movimientoContinuo?: 'agua' | 'peces' // Partículas/huesos independientes del reloj educativo.
  cicloEspera?: readonly (readonly [number, number])[] // Tramos visuales repetibles mientras habla Quibar.
  recursoProvisional?: string
}>

const etapasCicloAgua = Object.freeze([
  { nombre: 'Vista general', segundo: 0 },
  { nombre: 'Evaporación', segundo: 4 },
  { nombre: 'Condensación', segundo: 14 },
  { nombre: 'Lluvia', segundo: 24 },
  { nombre: 'Granizo y escorrentía', segundo: 34, espera: 41 },
  { nombre: 'Infiltración', segundo: 49 },
  { nombre: 'Aporte subterráneo', segundo: 56, espera: 64 },
  { nombre: 'Repaso', segundo: 68 }
].map(etapa => Object.freeze(etapa)))

const etapasPez = Object.freeze([
  { nombre: 'Pez solo', segundo: 0 },
  { nombre: 'Rostro', segundo: 30 },
  { nombre: 'Ojos', segundo: 60 },
  { nombre: 'Branquias', segundo: 90 },
  { nombre: 'Aletas', segundo: 120 },
  { nombre: 'Sistema digestivo', segundo: 150 },
  { nombre: 'Sistema óseo', segundo: 180 },
  { nombre: 'Pez solo', segundo: 210 }
].map(etapa => Object.freeze(etapa)))

const etapasEvolucion = Object.freeze([
  { nombre: 'Trilobite', segundo: 0, espera: 7.9 },
  { nombre: 'Vertebrado marino primitivo', segundo: 10, espera: 17.9 },
  { nombre: 'Pez', segundo: 20, espera: 27.9 },
  { nombre: 'Tetrápodo temprano', segundo: 30, espera: 37.9 },
  { nombre: 'Dimetrodon', segundo: 40, espera: 47.9 },
  { nombre: 'Cuadrúpedo terrestre', segundo: 50, espera: 57.9 },
  { nombre: 'Pterosaurio', segundo: 60, espera: 67.9 },
  { nombre: 'Tricerátops', segundo: 70, espera: 77.9 },
  { nombre: 'Estegosaurio', segundo: 80, espera: 87.9 },
  { nombre: 'Humano moderno', segundo: 90, espera: 99.8 }
].map(etapa => Object.freeze(etapa)))

const etapasPeces = Object.freeze([
  { nombre: 'Bagrecito', segundo: 0 },
  { nombre: 'Pejerrey Chileno', segundo: 10 },
  { nombre: 'Perca Trucha', segundo: 20 },
  { nombre: 'Puye Chico', segundo: 30 },
  { nombre: 'Tollo de Agua Dulce', segundo: 40 },
  { nombre: 'Trucha Arcoíris', segundo: 50 },
  { nombre: 'Bagre Chico', segundo: 60 },
  { nombre: 'Carmelita de Concepción', segundo: 70 },
  { nombre: 'Trucha Fario', segundo: 80 }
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
  1: presentacion({ etapas: etapasCicloAgua, movimientoContinuo: 'agua' }),

  2: presentacion({
    etapas: etapasEvolucion,
    cicloEspera: etapasEvolucion.map(e => [e.segundo, e.espera] as const)
  }),

  3: presentacion({ etapas: etapasPez, cicloEspera: [[2, 6], [32, 36], [62, 66], [92, 96], [122, 126], [154, 158], [184, 188], [212, 216]] }),
  4: presentacion({ etapas: etapasPeces, movimientoContinuo: 'peces' })
})

// ejemplo recurso provicional
// 4: presentacion({ recursoProvisional: estaciones[3]!.urlGlb })
