import { mkdirSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import contenido from '../shared/narraciones-contenido.json' with { type: 'json' }
import { presentaciones } from '../shared/estaciones.ts'

// Los guiones se derivan de la transcripción publicada: solo se añaden indicaciones de voz.
const carpeta = new URL('../docs/quibar-estacion2-nueva/', import.meta.url)
mkdirSync(carpeta, { recursive: true })
const etapas = presentaciones[2].etapas
const lineas = [['Etapa visible', 'Figura', 'Inicio GLB (s)', 'Fin GLB (s)', 'Idioma', 'Estado audio', 'Inicio MP3 (s)', 'Fin MP3 (s)', 'Archivo MP3']]
let pendientes = 0
for (const idioma of ['es', 'en']) {
  const relatos = contenido.filter(n => n.estacionId === 2 && n.idioma === idioma).sort((a, b) => a.etapa - b.etapa)
  assert.equal(relatos.length, etapas.length)
  const transcripciones = []
  for (const n of relatos) {
    const numero = n.etapa + 1
    transcripciones.push(`${numero}. ${n.titulo}\n\n${n.transcripcion}`)
    if (n.pendiente) {
      const etiquetas = ['curious', 'calm', 'calm']
      const guion = n.transcripcion.split('\n\n').map((p, i) => `[${etiquetas[i] ?? 'calm'}] ${p}`).join('\n\n')
      assert.equal(guion.replace(/\[(curious|calm)\] /g, ''), n.transcripcion)
      writeFileSync(new URL(`e2-etapa${numero}-${idioma}.txt`, carpeta), `${guion}\n`, 'utf8')
      pendientes++
    }
    lineas.push([numero, etapas[n.etapa].nombre, etapas[n.etapa].segundo, etapas[n.etapa + 1]?.segundo ?? 100, idioma,
      n.pendiente ? 'Pendiente de grabación' : 'Conservar segmento existente', n.inicio ?? '', n.fin ?? '',
      n.pendiente ? `quibar-e2-etapa${String(numero).padStart(2, '0')}-${idioma}.mp3` : n.urlAudio.split('/').at(-1)])
  }
  writeFileSync(new URL(`TRANSCRIPCIONES_${idioma.toUpperCase()}.txt`, carpeta), `${transcripciones.join('\n\n--------------------\n\n')}\n`, 'utf8')
}
writeFileSync(new URL('SECUENCIA_Y_AUDIOS.csv', carpeta), '\uFEFF' + lineas.map(fila => fila.map(v => `"${String(v).replaceAll('"', '""')}"`).join(';')).join('\r\n'), 'utf8')
console.log(`${pendientes} guiones pendientes exportados y verificados contra las transcripciones; secuencia de ${etapas.length} etapas por idioma.`)
