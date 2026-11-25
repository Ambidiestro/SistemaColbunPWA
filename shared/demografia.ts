export const rangosEdad = [
  { value: 'NO_INFORMADO', label: 'Prefiero no responder' },
  { value: 'MENOR_14', label: 'Menor de 14 años' },
  { value: 'DE_14_A_17', label: '14 a 17 años' },
  { value: 'DE_18_A_29', label: '18 a 29 años' },
  { value: 'DE_30_A_44', label: '30 a 44 años' },
  { value: 'DE_45_A_59', label: '45 a 59 años' },
  { value: 'DE_60_O_MAS', label: '60 años o más' }
] as const
export const sexos = [
  { value: '', label: 'Prefiero no responder' },
  { value: 'MUJER', label: 'Mujer' },
  { value: 'HOMBRE', label: 'Hombre' },
  { value: 'OTRO', label: 'Otro' }
] as const
// Catálogo reducido del prototipo: evita texto libre y agrupa otras procedencias.
export const comunas = [
  { value: '', label: 'Prefiero no responder' },
  { value: 'ALTO_BIOBIO', label: 'Alto Biobío' },
  { value: 'ANTUCO', label: 'Antuco' },
  { value: 'CABRERO', label: 'Cabrero' },
  { value: 'LAJA', label: 'Laja' },
  { value: 'LOS_ANGELES', label: 'Los Ángeles' },
  { value: 'MULCHEN', label: 'Mulchén' },
  { value: 'NACIMIENTO', label: 'Nacimiento' },
  { value: 'NEGRETE', label: 'Negrete' },
  { value: 'QUILACO', label: 'Quilaco' },
  { value: 'QUILLECO', label: 'Quilleco' },
  { value: 'SAN_ROSENDO', label: 'San Rosendo' },
  { value: 'SANTA_BARBARA', label: 'Santa Bárbara' },
  { value: 'TUCAPEL', label: 'Tucapel' },
  { value: 'YUMBEL', label: 'Yumbel' },
  { value: 'COLLIPULLI', label: 'Collipulli' },
  { value: 'RENAICO', label: 'Renaico' },
  { value: 'OTRA', label: 'Otra comuna' }
] as const
export interface Demografia {
  rangoEdad: typeof rangosEdad[number]['value']
  sexo: typeof sexos[number]['value'] | null
  comuna: typeof comunas[number]['value'] | null
}
export const demografiaVacia = (): Demografia => ({ rangoEdad: 'NO_INFORMADO', sexo: null, comuna: null })
export function validarDemografia(body: unknown): Demografia {
  if (!body || typeof body !== 'object' || Object.keys(body).sort().join() !== 'comuna,rangoEdad,sexo') throw new Error('Campos inválidos.')
  const datos = body as Demografia
  if (!rangosEdad.some(r => r.value === datos.rangoEdad)
    || (datos.sexo !== null && !sexos.some(s => s.value && s.value === datos.sexo))
    || (datos.comuna !== null && !comunas.some(c => c.value && c.value === datos.comuna))) throw new Error('Selecciona opciones válidas.')
  return { rangoEdad: datos.rangoEdad, sexo: datos.sexo, comuna: datos.comuna }
}

export function fechaEstadistica(ahora = new Date()) {
  const partes = new Intl.DateTimeFormat('en', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(ahora)
  const valor = (tipo: string) => partes.find(p => p.type === tipo)!.value
  return new Date(`${valor('year')}-${valor('month')}-${valor('day')}T00:00:00.000Z`)
}
