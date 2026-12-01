// Uso: node scripts/analizar-voz-quibar.cjs <carpeta-MP3> <ruta-a-playwright> [estacion]
// Decodifica los MP3 localmente; no envía voz ni requiere servicios de transcripción.
const fs = require('node:fs'), path = require('node:path')
const { chromium } = require(process.argv[3] || 'playwright')
const carpeta = process.argv[2] || 'contenido/quibar/entrega-v4/r2/ar/audio'
const narraciones = JSON.parse(fs.readFileSync('shared/narraciones-contenido.json', 'utf8'))
const estacion = process.argv[4] ? Number(process.argv[4]) : undefined
if (estacion !== undefined && ![1, 2, 3, 4].includes(estacion)) throw new Error('Estación inválida')
;(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true })
  const urlsVigentes = new Set(narraciones.map(n => n.urlAudio).filter(Boolean))
  const salida = estacion ? Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync('shared/quibar-voz.json', 'utf8'))).filter(([url]) => urlsVigentes.has(url))) : {}
  try {
    for (const url of new Set(narraciones.filter(n => !estacion || n.estacionId === estacion).map(n => n.urlAudio).filter(Boolean))) {
      const pagina = await browser.newPage()
      const archivo = path.join(carpeta, new URL(url).pathname.split('/').at(-1))
      const curva = await pagina.evaluate(async (base64) => {
        const buffer = Uint8Array.from(atob(base64), c => c.charCodeAt(0)).buffer
        const contexto = new OfflineAudioContext(1, 1, 24000)
        const audio = await contexto.decodeAudioData(buffer)
        const pcm = audio.getChannelData(0), hz = 20, paso = audio.sampleRate / hz, rms = []
        for (let i = 0; i < pcm.length; i += paso) {
          let energia = 0, fin = Math.min(pcm.length, i + paso)
          for (let j = i; j < fin; j++) energia += pcm[j] ** 2
          rms.push(Math.sqrt(energia / (fin - i)))
        }
        const orden = [...rms].sort((a, b) => a - b), referencia = orden[Math.floor(orden.length * .95)] || 1
        const umbral = Math.max(.003, referencia * .045)
        const niveles = rms.map(v => v < umbral ? 0 : Math.min(15, Math.max(1, Math.round(Math.sqrt(v / referencia) * 15))))
        const silencios = []
        let inicio = -1
        for (let i = 0; i <= niveles.length; i++) {
          if (niveles[i] === 0) { if (inicio < 0) inicio = i }
          else if (inicio >= 0) {
            if ((i - inicio) / hz >= .35) silencios.push([inicio / hz, i / hz])
            inicio = -1
          }
        }
        return { hz, duracion: audio.duration, niveles: niveles.map(n => n.toString(16)).join(''), silencios }
      }, fs.readFileSync(archivo).toString('base64'))
      salida[url] = curva
      console.log(path.basename(archivo), curva.duracion.toFixed(2), 's;', curva.silencios.length, 'pausas')
      await pagina.close()
    }
    fs.writeFileSync('shared/quibar-voz.json', JSON.stringify(salida) + '\n')
  } finally { await browser.close() }
})().catch(e => { console.error(e); process.exitCode = 1 })
