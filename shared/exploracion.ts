import type { Idioma } from './idiomas'

// Invitaciones de observación: no alteran el desafío ni desbloquean insignias.
const detalles: Record<number, readonly (readonly [string, string, string, string])[]> = {
  1: [
    ['La cuenca', 'The basin', 'Gira el paisaje y sigue el camino del agua entre las montañas y el río.', 'Rotate the landscape and follow the water between the mountains and the river.'],
    ['Evaporación', 'Evaporation', 'Busca las flechas que suben: muestran el paso del agua hacia la atmósfera.', 'Find the upward arrows: they show water moving into the atmosphere.'],
    ['La nube', 'The cloud', 'Acércate a la nube y observa cómo cambia durante esta etapa.', 'Move closer to the cloud and watch how it changes during this stage.'],
    ['Lluvia', 'Rain', 'Sigue una gota desde la nube hacia el suelo. ¿Hacia dónde continúa el agua?', 'Follow a drop from the cloud to the ground. Where does the water go next?'],
    ['Granizo y río', 'Hail and river', 'Observa el granizo y busca el flujo que recorre la superficie.', 'Watch the hail and find the water flowing over the surface.'],
    ['Bajo el suelo', 'Below ground', 'Gira el paisaje para mirar el corte del suelo y el agua que entra en él.', 'Rotate the landscape to see the soil cross-section and the water entering it.'],
    ['Agua subterránea', 'Groundwater', 'Busca el recorrido del agua bajo la superficie y su conexión con el río.', 'Find the water path below the surface and its connection to the river.'],
    ['Un ciclo conectado', 'A connected cycle', 'Recorre el paisaje una vez más y relaciona los procesos que acabas de observar.', 'Explore the landscape again and connect the processes you have just seen.']
  ],
  2: [
    [
      'Trilobite',
      'Trilobite',
      'Observa los segmentos y compara la cabeza con el resto del cuerpo.',
      'Observe the segments and compare the head with the rest of the body.'
    ],
    [
      'Vertebrado marino',
      'Marine vertebrate',
      'Gira la figura y observa su silueta alargada y cómo se mueve.',
      'Rotate the figure and observe its elongated outline and movement.'
    ],
    [
      'Pez',
      'Fish',
      'Compara la cabeza, la cola y las aletas con la figura anterior.',
      'Compare the head, tail and fins with the previous figure.'
    ],
    [
      'Tetrápodo temprano',
      'Early tetrapod',
      'Busca las cuatro extremidades y observa cómo sostiene el cuerpo.',
      'Find its four limbs and observe how they support the body.'
    ],
    [
      'Dimetrodon',
      'Dimetrodon',
      'Mira de perfil la vela dorsal. No era un dinosaurio.',
      'Look at the dorsal sail from the side. It was not a dinosaur.'
    ],
    [
      'Cuadrúpedo terrestre',
      'Land quadruped',
      'Observa los apoyos y la postura sin atribuir una especie al modelo.',
      'Observe the stance and posture without assigning a species to the model.'
    ],
    [
      'Pterosaurio',
      'Pterosaur',
      'Gira la figura y compara sus alas con las extremidades anteriores.',
      'Rotate the figure and compare its wings with the previous limbs.'
    ],
    [
      'Tricerátops',
      'Triceratops',
      'Busca sus tres cuernos y la gola detrás de la cabeza.',
      'Find its three horns and the frill behind the head.'
    ],
    [
      'Estegosaurio',
      'Stegosaur',
      'Compara las placas del lomo con las espinas de la cola. Esta figura vivió antes que Tricerátops.',
      'Compare the back plates with the tail spikes. This animal lived before Triceratops.'
    ],
    [
      'Humano moderno',
      'Modern human',
      'La evolución se ramifica: las figuras anteriores no forman una cadena directa hacia nosotros.',
      'Evolution branches out: the previous figures do not form a direct chain leading to us.'
    ]
  ],
  3: [
    ['Anatomía del pez', 'Fish anatomy', 'Gira el pez: el corte lateral permite observar sus estructuras internas.', 'Rotate the fish: the side cutaway reveals its internal structures.'],
    ['Rostro', 'Head', 'Acércate a la cabeza y distingue la boca y la zona que protege las branquias.', 'Look closely at the head and identify the mouth and the area protecting the gills.'],
    ['Ojos', 'Eyes', 'Observa la posición de los ojos a los lados de la cabeza.', 'Observe the position of the eyes on the sides of the head.'],
    ['Branquias', 'Gills', 'Busca las estructuras detrás de la cabeza relacionadas con la respiración.', 'Find the structures behind the head involved in breathing.'],
    ['Aletas', 'Fins', 'Gira el pez y compara sus aletas: no todas tienen la misma forma ni función.', 'Rotate the fish and compare its fins: they differ in shape and function.'],
    ['Sistema digestivo', 'Digestive system', 'Sigue el recorrido del aparato digestivo visible en el corte lateral.', 'Follow the digestive tract visible in the side cutaway.'],
    ['Esqueleto', 'Skeleton', 'Busca la columna vertebral y las estructuras que sostienen el cuerpo.', 'Find the spine and the structures supporting the body.'],
    ['Conecta las partes', 'Connect the parts', 'Relaciona las estructuras que observaste con el movimiento, la alimentación y la respiración.', 'Connect the structures you observed with movement, feeding and breathing.']
  ]
}
export function detalleExploracion(estacion: number, etapa: number, idioma: Idioma, nombre: string) {
  const d = detalles[estacion]?.[etapa]
  if (d) return { etiqueta: d[idioma === 'en' ? 1 : 0], invitacion: d[idioma === 'en' ? 3 : 2] }
  return {
    etiqueta: nombre,
    invitacion: idioma === 'en'
      ? 'Rotate this fish and compare its body, mouth and fins. Open its profile to read its scientific name, size and conservation information.'
      : 'Gira este pez y compara su cuerpo, boca y aletas. Revisa en la ficha su nombre científico, tamaño e información de conservación.'
  }
}
