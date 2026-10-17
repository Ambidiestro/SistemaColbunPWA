// Catálogo incluido en el bundle precacheado: disponible también sin API/red.
// Al sustituir contenido, usar un nombre nuevo y aumentar versionContenido.
export const estaciones = Object.freeze([1, 2, 3, 4].map(id => Object.freeze({
  id,
  nombre: `Estación ${id}`,
  versionContenido: 1,
  urlGlb: 'https://assets.ambidiestro.dev/ar/pez.glb',
  urlMind: `https://assets.ambidiestro.dev/ar/target${id}.mind`
})))
