// Datos sintéticos. Este archivo no se copia a la imagen Docker de producción.
export function crearDbDePrueba(total = 23) {
  const filas = Array.from({ length: total }, (_, i) => ({
    id: i + 1, rangoEdad: i % 2 ? 'DE_30_A_44' : 'DE_18_A_29',
    sexo: i % 3 ? 'HOMBRE' : null, comuna: i % 2 ? 'QUILACO' : null,
    fecha: new Date('2026-10-17T00:00:00.000Z')
  }))
  const catalogo = []
  const eventos = [1, 1, 1, 2, 3, 4].map((id, i) => ({ tipo: 'estacion_visitada', estacionId: id, procesado: i % 2 === 0 }))
  eventos.push({ tipo: 'trivia_respondida', estacionId: 1 }, { tipo: 'estacion_visitada', estacionId: '1' })
  const consultas = []
  const db = {
    metricaDemografica: {
      async count() { return filas.length },
      async groupBy(args) {
        consultas.push(['groupBy', args])
        const campo = args.by[0]
        const grupos = new Map()
        const fuente = args.where?.comuna?.not === null ? filas.filter(f => f.comuna !== null) : filas
        for (const fila of fuente) grupos.set(fila[campo], (grupos.get(fila[campo]) ?? 0) + 1)
        const resultado = [...grupos].map(([valor, cuenta]) => ({ [campo]: valor, _count: { _all: cuenta } }))
        resultado.sort((a, b) => (campo === 'comuna' ? b._count._all - a._count._all : 0)
          || String(a[campo] ?? '').localeCompare(String(b[campo] ?? '')))
        return resultado.slice(0, args.take ?? resultado.length)
      },
      async findMany(args) {
        consultas.push(['findMany', args])
        return [...filas].sort((a, b) => b.fecha - a.fecha || b.id - a.id).slice(args.skip, args.skip + args.take)
      }
    },
    estacion: {
      async count() { return catalogo.length },
      async findMany() { return catalogo.map(e => ({ ...e })) },
      async findUnique({ where }) { return catalogo.find(e => e.id === where.id) ?? null },
      async updateMany({ where, data }) {
        const fila = catalogo.find(e => e.id === where.id && e.versionContenido === where.versionContenido)
        if (!fila) return { count: 0 }
        Object.assign(fila, data)
        return { count: 1 }
      },
      async createMany({ data, skipDuplicates }) {
        let count = 0
        for (const fila of data) {
          if (catalogo.some(e => e.id === fila.id)) {
            if (skipDuplicates) continue
            throw new Error('ID duplicado')
          }
          catalogo.push({ ...fila })
          count++
        }
        return { count }
      }
    },
    colaTelemetria: {
      async count(args) {
        consultas.push(['countEvento', args])
        return eventos.filter(e => args.where.AND.every(f => e[f.datos.path.slice(2)] === f.datos.equals)).length
      }
    },
    async $transaction(fn, opciones) {
      consultas.push(['transaction', opciones])
      return fn(db)
    }
  }
  return { db, filas, catalogo, eventos, consultas }
}
