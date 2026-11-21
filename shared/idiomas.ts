import ingles from './idiomas/en.json' with { type: 'json' }

export type Idioma = 'es' | 'en'
const mensajes: Readonly<Record<string, string>> = ingles
const escapar = (texto: string) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const variables = Object.entries(mensajes).filter(([clave]) => /\{\d+\}/u.test(clave)).map(([clave, valor]) => ({
  patron: new RegExp('^' + clave.split(/\{\d+\}/u).map(escapar).join('(.+?)') + '$', 'u'), valor
}))

// El español es la fuente editorial; nunca se traducen valores enviados a la API.
export function traducir(entrada: unknown, idioma: Idioma): string {
  if (entrada == null) return ''
  const texto = String(entrada)
  if (idioma === 'es') return texto
  const clave = texto.replace(/\s+/gu, ' ').trim()
  if (mensajes[clave] !== undefined) return mensajes[clave]
  for (const { patron, valor } of variables) {
    const partes = clave.match(patron)
    if (partes) return valor.replace(/\{(\d+)\}/gu, (_, i) => traducir(partes[Number(i) + 1] ?? '', idioma))
  }
  return texto
}
