export interface GrupoMetrica { valor: string | null, etiqueta: string, total: number }
export interface VisitasEstacion { id: number, nombre: string, total: number }
export interface FilaDemografica {
  id: number
  rangoEdad: string
  sexo: string | null
  comuna: string | null
  fecha: string
}
export interface ResumenMetricas {
  totalRespuestas: number
  totalVisitasEstaciones: number
  estacionesMasVisitadas: VisitasEstacion[]
  visitasPorEstacion: VisitasEstacion[]
  porRangoEdad: GrupoMetrica[]
  porSexo: GrupoMetrica[]
  topComunas: GrupoMetrica[]
  filas: FilaDemografica[]
  pagina: number
  tamanoPagina: number
  totalPaginas: number
}
