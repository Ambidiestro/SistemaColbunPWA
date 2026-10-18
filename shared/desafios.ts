export interface DesafioEstacion {
  id: string
  pregunta: string
  opciones: readonly { id: string, texto: string }[]
  correcta: string
  explicacion: string
  insignia: string
  provisional: boolean
}

// Demostración autorizada; reemplazar por contenidos revisados por el equipo educativo.
// Cambiar el id de la pregunta al modificar sus opciones o respuesta correcta.
export const desafios: Readonly<Record<number, DesafioEstacion>> = {
  1: {
    id: 'demo-agua-v1', provisional: true, insignia: 'Explorador del agua',
    pregunta: '¿Qué hábito ayuda a cuidar el agua?',
    opciones: [{ id: 'A', texto: 'Dejar una llave abierta sin usarla' }, { id: 'B', texto: 'Cerrar la llave cuando no la necesitamos' }, { id: 'C', texto: 'Ignorar una fuga de agua' }],
    correcta: 'B', explicacion: 'Cerrar las llaves y reparar fugas evita desperdiciar agua.'
  },
  2: {
    id: 'demo-energia-v1', provisional: true, insignia: 'Explorador de la energía',
    pregunta: '¿Qué mueve una turbina en una central hidroeléctrica?',
    opciones: [{ id: 'A', texto: 'El movimiento del agua' }, { id: 'B', texto: 'Una pila dentro del río' }, { id: 'C', texto: 'La luz de una linterna' }],
    correcta: 'A', explicacion: 'El agua en movimiento hace girar la turbina, conectada a un generador.'
  },
  3: {
    id: 'demo-entorno-v1', provisional: true, insignia: 'Cuidador del entorno',
    pregunta: '¿Qué debemos hacer con nuestros residuos durante una visita?',
    opciones: [{ id: 'A', texto: 'Arrojarlos al agua' }, { id: 'B', texto: 'Dejarlos entre las plantas' }, { id: 'C', texto: 'Llevarlos a un lugar habilitado para desecharlos' }],
    correcta: 'C', explicacion: 'Usar lugares habilitados evita dejar residuos en el entorno.'
  },
  4: {
    id: 'demo-recorrido-v1', provisional: true, insignia: 'Visitante responsable',
    pregunta: '¿Cómo realizamos un recorrido responsable?',
    opciones: [{ id: 'A', texto: 'Respetando señalización y senderos habilitados' }, { id: 'B', texto: 'Entrando a cualquier zona cerrada' }, { id: 'C', texto: 'Ignorando las indicaciones del lugar' }],
    correcta: 'A', explicacion: 'La señalización y los senderos habilitados orientan una visita responsable.'
  }
}
