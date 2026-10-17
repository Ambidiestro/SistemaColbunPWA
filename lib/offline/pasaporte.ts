import { modificarPasaporte, pasaporteVacio } from './db.ts'
import { validarEstacion, validarOpcion } from '../../shared/telemetria.ts'
import type { DatosEvento, DatosTrivia } from '../../shared/telemetria.ts'

export function guardarProgresoLocal(idEstacion: number, trivia?: DatosTrivia) {
  validarEstacion(idEstacion)
  if (trivia) validarOpcion(trivia.opcionId)
  return modificarPasaporte((pasaporte) => {
    pasaporte.uuid ??= crypto.randomUUID()
    const eventos: DatosEvento[] = []
    if (!pasaporte.estacionesVisitadas.includes(idEstacion)) {
      pasaporte.estacionesVisitadas.push(idEstacion)
      eventos.push({ tipo: 'estacion_visitada', estacionId: idEstacion })
    }
    if (trivia && pasaporte.respuestasTrivias[idEstacion]?.opcionId !== trivia.opcionId) {
      pasaporte.respuestasTrivias[idEstacion] = { opcionId: trivia.opcionId }
      eventos.push({ tipo: 'trivia_respondida', estacionId: idEstacion, opcionId: trivia.opcionId })
    }
    return { pasaporte, eventos }
  })
}
// Reinicia el progreso; conserva los eventos anónimos pendientes de entrega.
export const reiniciarPasaporteLocal = () => modificarPasaporte(() => ({ pasaporte: pasaporteVacio(), eventos: [] }))
