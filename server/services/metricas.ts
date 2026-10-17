import type { PrismaClient } from '../generated/prisma/client'
import type { GrupoMetrica, ResumenMetricas } from '../../shared/metricas.ts'
import { rangosEdad, sexos, comunas } from '../../shared/demografia.ts'
import { estaciones } from '../../shared/estaciones.ts'

export function validarPagina(query: Record<string, unknown>) {
  if (Object.keys(query).some(k => !['pagina', 'tamanoPagina'].includes(k))) throw new Error('Parámetros desconocidos.')
  const entero = (valor: unknown, defecto: number, maximo: number) => {
    if (valor === undefined) return defecto
    if (typeof valor !== 'string' || !/^[1-9]\d{0,7}$/.test(valor)) throw new Error('Paginación inválida.')
    const n = Number(valor)
    if (n > maximo) throw new Error('Paginación fuera de rango.')
    return n
  }
  return { pagina: entero(query.pagina, 1, 1_000_000), tamanoPagina: entero(query.tamanoPagina, 20, 50) }
}

const etiquetar = (valor: string | null, catalogo: ReadonlyArray<{ value: string, label: string }>) =>
  catalogo.find(item => item.value === (valor ?? ''))?.label ?? 'Sin clasificar'

function grupos(valores: Array<{ valor: string | null, total: number }>, catalogo: ReadonlyArray<{ value: string, label: string }>): GrupoMetrica[] {
  return valores.map(item => ({ ...item, etiqueta: etiquetar(item.valor, catalogo) }))
}

export async function consultarMetricas(db: PrismaClient, opciones: { pagina: number, tamanoPagina: number }): Promise<ResumenMetricas> {
  // Todas las cifras y la página corresponden a la misma vista de MySQL.
  return db.$transaction(async (tx) => {
    const totalRespuestas = await tx.metricaDemografica.count()
    const totalPaginas = Math.max(1, Math.ceil(totalRespuestas / opciones.tamanoPagina))
    const pagina = Math.min(opciones.pagina, totalPaginas)
    const [edad, sexo, comuna, filas, catalogo, conteos] = await Promise.all([
      tx.metricaDemografica.groupBy({ by: ['rangoEdad'], _count: { _all: true }, orderBy: { rangoEdad: 'asc' } }),
      tx.metricaDemografica.groupBy({ by: ['sexo'], _count: { _all: true }, orderBy: { sexo: 'asc' } }),
      tx.metricaDemografica.groupBy({ by: ['comuna'], where: { comuna: { not: null } }, _count: { _all: true }, orderBy: [{ _count: { id: 'desc' } }, { comuna: 'asc' }], take: 5 }),
      tx.metricaDemografica.findMany({
        select: { id: true, rangoEdad: true, sexo: true, comuna: true, fecha: true },
        orderBy: [{ fecha: 'desc' }, { id: 'desc' }], skip: (pagina - 1) * opciones.tamanoPagina, take: opciones.tamanoPagina
      }),
      tx.estacion.findMany({ where: { id: { in: estaciones.map(e => e.id) } }, select: { id: true, nombre: true } }),
      Promise.all(estaciones.map(e => tx.colaTelemetria.count({
        where: { AND: [
          { datos: { path: '$.tipo', equals: 'estacion_visitada' } },
          { datos: { path: '$.estacionId', equals: e.id } }
        ] }
      })))
    ])
    const visitasPorEstacion = estaciones.map((e, indice) => ({
      id: e.id, nombre: catalogo.find(c => c.id === e.id)?.nombre ?? e.nombre, total: conteos[indice] ?? 0
    }))
    const maximo = Math.max(...conteos)
    return {
      totalRespuestas,
      totalVisitasEstaciones: conteos.reduce((a, b) => a + b, 0),
      estacionesMasVisitadas: maximo > 0 ? visitasPorEstacion.filter(e => e.total === maximo) : [],
      visitasPorEstacion,
      porRangoEdad: grupos(edad.map(g => ({ valor: g.rangoEdad, total: g._count._all })), rangosEdad),
      porSexo: grupos(sexo.map(g => ({ valor: g.sexo, total: g._count._all })), sexos),
      topComunas: grupos(comuna.map(g => ({ valor: g.comuna, total: g._count._all })), comunas),
      filas: filas.map(f => ({ ...f, fecha: f.fecha.toISOString().slice(0, 10) })),
      pagina, tamanoPagina: opciones.tamanoPagina, totalPaginas
    }
  }, { isolationLevel: 'RepeatableRead', maxWait: 5000, timeout: 15000 })
}
