// Presentación visual; el catálogo y el pasaporte siguen siendo la fuente de los estados.
export const identidadEstaciones: Record<number, { icono: string, color: string, tema: string, descripcion: string }> = {
  1: { icono: 'i-lucide-droplets', color: '#00b2e6', tema: 'El agua conecta todo', descripcion: 'Sigue el agua entre las nubes, la montaña, el río y el suelo.' },
  2: { icono: 'i-lucide-sprout', color: '#8bbb2f', tema: 'La vida se transforma', descripcion: 'Viaja por las etapas de la evolución y descubre formas de vida del pasado.' },
  3: { icono: 'i-lucide-fish', color: '#ff8031', tema: 'Una mirada al interior', descripcion: 'Explora la anatomía de un pez: sus branquias, aletas, órganos y esqueleto.' },
  4: { icono: 'i-lucide-waves', color: '#3662b2', tema: 'Habitantes del Biobío', descripcion: 'Reconoce peces de la cuenca y conoce sus características y conservación.' }
}
export const nombreEstacion = (nombre: string) => nombre.replace(/^Estación \d+:?\s*/u, '')
