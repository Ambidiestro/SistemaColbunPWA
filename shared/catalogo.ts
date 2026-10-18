export interface Estacion {
  id: number
  nombre: string
  versionContenido: number
  urlGlb: string
  urlMind: string
}

export function validarIdEstacion(valor: unknown): number {
  if (typeof valor !== 'string' || !/^[1-4]$/.test(valor)) throw new Error('Estación inválida.')
  return Number(valor)
}

function version(valor: unknown): number {
  if (typeof valor !== 'number' || !Number.isInteger(valor) || valor < 1 || valor > 4_294_967_295) {
    throw new Error('La versión debe ser un entero positivo válido.')
  }
  return valor
}

function nombre(valor: unknown): string {
  if (typeof valor !== 'string' || !valor.trim() || valor.trim().length > 120 || /[<>]/.test(valor)
    || [...valor].some(c => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127)) {
    throw new Error('El nombre debe tener entre 1 y 120 caracteres de texto.')
  }
  return valor.trim()
}

export function validarUrlContenido(valor: unknown, extension: 'glb' | 'mind'): string {
  if (typeof valor !== 'string' || valor.length > 2048) throw new Error('URL inválida.')
  const url = new URL(valor)
  if (url.origin !== 'https://assets.ambidiestro.dev' || !url.pathname.startsWith('/ar/')
    || !url.pathname.toLowerCase().endsWith(`.${extension}`) || url.username || url.password || url.search || url.hash) {
    throw new Error(`Usa una URL HTTPS de assets.ambidiestro.dev/ar/ terminada en .${extension}, sin parámetros.`)
  }
  return url.href
}

export function validarCatalogo(datos: unknown): Estacion[] {
  if (!Array.isArray(datos) || datos.length !== 4) throw new Error('Se requieren las cuatro estaciones.')
  const resultado = datos.map((e): Estacion => {
    if (!e || typeof e !== 'object' || typeof e.id !== 'number') throw new Error('Catálogo inválido.')
    return { id: validarIdEstacion(String(e.id)), nombre: nombre(e.nombre), versionContenido: version(e.versionContenido),
      urlGlb: validarUrlContenido(e.urlGlb, 'glb'), urlMind: validarUrlContenido(e.urlMind, 'mind') }
  }).sort((a, b) => a.id - b.id)
  if (new Set(resultado.map(e => e.id)).size !== 4) throw new Error('Hay estaciones repetidas.')
  return resultado
}

export function validarEdicion(datos: unknown) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) throw new Error('Edición inválida.')
  const d = datos as Record<string, unknown>
  if (Object.keys(d).some(k => !['versionActual', 'versionContenido', 'nombre', 'urlGlb', 'urlMind'].includes(k))) {
    throw new Error('La edición contiene campos no permitidos.')
  }
  const versionActual = version(d.versionActual)
  const versionContenido = version(d.versionContenido)
  if (versionContenido <= versionActual) throw new Error('Aumenta la versión del contenido para publicar.')
  const cambios: Partial<Pick<Estacion, 'nombre' | 'urlGlb' | 'urlMind'>> & { versionContenido: number } = { versionContenido }
  if ('nombre' in d) cambios.nombre = nombre(d.nombre)
  if ('urlGlb' in d) cambios.urlGlb = validarUrlContenido(d.urlGlb, 'glb')
  if ('urlMind' in d) cambios.urlMind = validarUrlContenido(d.urlMind, 'mind')
  return { versionActual, cambios }
}
