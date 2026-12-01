export const CACHE_RECURSOS = 'angostura-assets-v1'

// R2 conserva los nombres: la revisión evita recuperar los GLB anteriores.
const modelosRevisados = new Set([
  'https://assets.ambidiestro.dev/ar/Estacion_evolutiva_E2.glb',
  'https://assets.ambidiestro.dev/ar/Pez_E3.glb'
])
export function urlRecursoVersionado(valor: string) {
  return modelosRevisados.has(valor) ? `${valor}?v=20261127` : valor
}

export function esUrlRecurso(url: URL, extension: string) {
  const origenPermitido = url.origin === 'https://ambidiestro.dev'
    || (url.origin === 'https://assets.ambidiestro.dev' && url.pathname.startsWith('/ar/'))
  return origenPermitido && url.pathname.toLowerCase().endsWith(`.${extension}`)
    && !url.username && !url.password && !url.hash
    && (!url.search || (modelosRevisados.has(`${url.origin}${url.pathname}`) && url.search === '?v=20261127'))
}

export function validarUrlRecurso(valor: string, extension: string) {
  const url = new URL(valor)
  if (!esUrlRecurso(url, extension)) {
    throw new Error(`El .${extension} debe usar una URL HTTPS de ambidiestro.dev o assets.ambidiestro.dev/ar/, sin parámetros.`)
  }
  return url.href
}
