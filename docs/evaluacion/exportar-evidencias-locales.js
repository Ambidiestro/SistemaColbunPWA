// Ejecutar en la consola de la PWA del teléfono inspeccionada desde el computador.
// Solo lectura. Descarga la cola y consultas SELECT; no modifica MySQL ni IndexedDB.
;(async () => {
  if (!(await indexedDB.databases()).some(db => db.name === 'angostura-visitante-v1')) {
    throw new Error('No existe el almacenamiento del recorrido en este navegador.')
  }
  const db = await new Promise((resolve, reject) => {
    const r = indexedDB.open('angostura-visitante-v1')
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
  try {
    const eventos = await new Promise((resolve, reject) => {
      const r = db.transaction('telemetria', 'readonly').objectStore('telemetria').getAll()
      r.onsuccess = () => resolve(r.result.map(({ eventId, datos, fecha }) => ({ eventId, datos, fecha })))
      r.onerror = () => reject(r.error)
    })
    const descargar = (nombre, texto, tipo) => {
      const url = URL.createObjectURL(new Blob([texto], { type: tipo }))
      const a = document.createElement('a')
      a.href = url
      a.download = nombre
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
    }
    descargar('eventos-locales.json', JSON.stringify({ fechaExportacion: new Date().toISOString(), origen: location.origin, online: navigator.onLine, eventos }, null, 2), 'application/json')
    const ids = eventos.map(e => e.eventId)
    if (ids.length && ids.every(id => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))) {
      const lista = ids.map(id => `'${id}'`).join(',\n  ')
      descargar('comprobar-mysql.sql', `-- Selecciona primero la base del proyecto en phpMyAdmin. Solo lectura.\nSELECT DATABASE() AS base_seleccionada;\n-- Se esperan ${ids.length} filas con estos identificadores después de sincronizar.\nSELECT eventId, datos, fecha FROM ColaTelemetria\nWHERE eventId IN (${lista}) ORDER BY fecha, eventId;\nSELECT COUNT(*) AS recibidos, COUNT(DISTINCT eventId) AS identificadores_unicos\nFROM ColaTelemetria WHERE eventId IN (${lista});\n`, 'text/plain')
    }
    console.info(`Exportados ${eventos.length} eventos pendientes. No se incluyó el UUID del pasaporte.`)
  } finally { db.close() }
})()
