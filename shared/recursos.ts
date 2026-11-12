export const CACHE_RECURSOS = 'angostura-assets-v1'

export function esUrlRecurso(url: URL, extension: string) {
  const origenPermitido = url.origin === 'https://ambidiestro.dev'
    || (url.origin === 'https://assets.ambidiestro.dev' && url.pathname.startsWith('/ar/'))
  return origenPermitido && url.pathname.toLowerCase().endsWith(`.${extension}`)
    && !url.username && !url.password && !url.search && !url.hash
}

export function validarUrlRecurso(valor: string, extension: string) {
  const url = new URL(valor)
  if (!esUrlRecurso(url, extension)) {
    throw new Error(`El .${extension} debe usar una URL HTTPS de ambidiestro.dev o assets.ambidiestro.dev/ar/, sin parámetros.`)
  }
  return url.href
}
