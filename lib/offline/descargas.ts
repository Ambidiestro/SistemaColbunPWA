export interface DescargaLocal {
  estacionId: number
  urls: string[]
  estado: 'descargada' | 'pendiente'
  verificadaEn: number
}

// Base independiente: no modifica ni borra el pasaporte o la telemetría.
export async function guardarEstadoDescargas(estados: DescargaLocal[]) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('angostura-descargas-v1', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('estaciones', { keyPath: 'estacionId' })
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
  })
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('estaciones', 'readwrite')
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error ?? new Error('No se pudo guardar el estado de las descargas.'))
      for (const estado of estados) tx.objectStore('estaciones').put(estado)
    })
  } finally { db.close() }
}
