import { modificarPasaporte, pasaporteVacio } from './db.ts'
import { validarEstacion, validarOpcion } from '../../shared/telemetria.ts'
import type { DatosEvento, DatosTrivia } from '../../shared/telemetria.ts'
import { desafios } from '../../shared/desafios.ts'
import { exigirSecuencia } from '../../shared/progreso.ts'

export function guardarProgresoLocal(idEstacion: number, trivia?: DatosTrivia) {
  validarEstacion(idEstacion)
  if (trivia) validarOpcion(trivia.opcionId)
  return modificarPasaporte((pasaporte) => {
    exigirSecuencia(idEstacion, pasaporte.insignias)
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

export function responderDesafioLocal(idEstacion: number, opcionId: string) {
  validarEstacion(idEstacion)
  validarOpcion(opcionId)
  const desafio = desafios[idEstacion]
  if (!desafio || !desafio.opciones.some(o => o.id === opcionId)) throw new Error('Opción no disponible.')
  return modificarPasaporte((pasaporte) => {
    if (!pasaporte.estacionesVisitadas.includes(idEstacion)) throw new Error('Escanea el target antes de responder.')
    if (pasaporte.insignias[idEstacion]?.desafioId === desafio.id) return { pasaporte, eventos: [] }
    exigirSecuencia(idEstacion, pasaporte.insignias)
    const anterior = pasaporte.respuestasTrivias[idEstacion]
    const correcta = opcionId === desafio.correcta
    pasaporte.respuestasTrivias[idEstacion] = { opcionId, desafioId: desafio.id, correcta }
    if (correcta) pasaporte.insignias[idEstacion] = { desafioId: desafio.id }
    const eventos: DatosEvento[] = anterior?.opcionId === opcionId && anterior.desafioId === desafio.id
      ? []
      : [{ tipo: 'trivia_respondida', estacionId: idEstacion, opcionId }]
    return { pasaporte, eventos }
  })
}
// Reinicia el progreso; conserva los eventos anónimos pendientes de entrega.
export const reiniciarPasaporteLocal = () => modificarPasaporte(() => ({ pasaporte: pasaporteVacio(), eventos: [] }))
