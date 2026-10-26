// Catálogo inicial compartido por la PWA offline y la carga inicial de MySQL.
// Sustituir una URL requiere un nombre nuevo y aumentar versionContenido.
export const estaciones = Object.freeze([1, 2, 3, 4].map(id => Object.freeze({
  id,
  nombre: `Estación ${id}`,
  versionContenido: 1,
  urlGlb: 'https://assets.ambidiestro.dev/ar/pez_secuencia_educativa.glb',
  urlMind: `https://assets.ambidiestro.dev/ar/targets_estacion${id}.mind`
})))
