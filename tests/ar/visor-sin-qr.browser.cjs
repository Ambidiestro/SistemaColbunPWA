// Prueba del componente con WebGL real y recursos locales. No sustituye la prueba física.
// PLAYWRIGHT_MODULE: ruta a Playwright si no está en node_modules.
// AR_FIXTURES: directorio con 1.glb ... 4.glb, target.mind y audio/*.mp3.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')

const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const fixture = 'app/pages/__prueba-respaldo.vue'
const dir = process.env.AR_FIXTURES
assert.ok(dir, 'Configura AR_FIXTURES')
assert.equal(fs.existsSync(fixture), false)
const salida = 'tmp/pdfs/eva4-is/navegador'
fs.mkdirSync(salida, { recursive: true })
fs.writeFileSync(fixture, `<script setup lang="ts">
import { estaciones } from '~~/shared/estaciones'
const route = useRoute(); const libre = computed(() => route.query.modo !== 'guiado')
const { guardarProgreso } = usePasaporte()
function registrar(tipo: string, id: number) { (window as any).__eventos.push({tipo,id}); if (!libre.value) void guardarProgreso(id) }
onMounted(() => { (window as any).__eventos = [] })
</script><template><ArViewer :id-estacion="1" :url-glb="estaciones[0]!.urlGlb" :url-mind="estaciones[0]!.urlMind" :catalogo-libre="libre ? estaciones : undefined" @explorado="registrar('manual', $event)" @detectado="registrar('qr', $event)" @salir="navigateTo('/')" /></template>`)
;(async () => {
  let server, browser
  const resultado = { casos: [], errores: [] }
  try {
    server = spawn(process.execPath, ['node_modules/nuxt/bin/nuxt.mjs', 'dev', '--host', '127.0.0.1', '--port', '3097'], {
      windowsHide: true, env: { ...process.env, SEED_ESTACIONES: 'false', NUXT_TELEMETRY_DISABLED: '1' }, stdio: ['ignore', 'pipe', 'pipe']
    })
    const log = fs.createWriteStream(`${salida}/servidor.txt`)
    server.stdout.pipe(log)
    server.stderr.pipe(log)
    for (let i = 0; i < 120; i++) {
      try {
        if ((await fetch('http://127.0.0.1:3097/', { signal: AbortSignal.timeout(1500) })).ok) break
      } catch { /* El servidor todavía está arrancando. */ }
      await new Promise(resolve => setTimeout(resolve, 500))
    }
    browser = await chromium.launch({ channel: 'msedge', headless: true })
    const page = await browser.newPage({ viewport: { width: 393, height: 851 } })
    page.on('pageerror', error => resultado.errores.push(error.message))
    await page.addInitScript(() => {
      window.__camaras = 0
      navigator.mediaDevices.getUserMedia = async () => {
        window.__camaras++
        throw new DOMException('Cámara denegada', 'NotAllowedError')
      }
    })
    await page.route('**/api/**', route => route.fulfill({ status: 503, body: 'Sin servidor' }))
    const glbs = ['Ciclo_del_agua_E1.glb', 'Estacion_evolutiva_E2.glb', 'Pez_E3.glb', 'Peces_E4.glb']
    await page.route('https://assets.ambidiestro.dev/**', (route) => {
      const nombre = new URL(route.request().url()).pathname.split('/').at(-1)
      if (nombre.endsWith('.mind')) return route.fulfill({ body: fs.readFileSync(path.join(dir, 'target.mind')) })
      return route.abort() // Los modelos y el audio deben leerse de la caché.
    })
    async function abrir(modo = 'libre') {
      await page.goto(`http://127.0.0.1:3097/__prueba-respaldo?modo=${modo}`, { waitUntil: 'networkidle', timeout: 90000 })
      // La consola de desarrollo flotante no forma parte de la versión publicada.
      await page.addStyleTag({ content: '#nuxt-devtools-container { display: none !important; }' })
      const { estaciones } = await import('../../shared/estaciones.ts')
      const { recursosDeEstacion } = await import('../../shared/narraciones.ts')
      for (const e of estaciones) for (const r of recursosDeEstacion(e).filter(r => r.extension !== 'mind')) {
        const nombre = new URL(r.url).pathname.split('/').at(-1)
        const archivo = r.extension === 'glb' ? `${glbs.indexOf(nombre) + 1}.glb` : `audio/${nombre}`
        await page.evaluate(async ({ url, base64, tipo }) => {
          const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0))
          const cache = await caches.open('prueba-recursos')
          await cache.put(url, new Response(bytes, { headers: { 'content-type': tipo } }))
        }, { url: r.url, base64: fs.readFileSync(path.join(dir, archivo)).toString('base64'), tipo: r.extension === 'glb' ? 'model/gltf-binary' : 'audio/mpeg' })
      }
    }
    async function listo() {
      await page.getByRole('button', { name: 'Etapa siguiente', exact: true }).waitFor({ timeout: 60000 })
      assert.equal(await page.locator('canvas.a-canvas').count(), 1)
      assert.equal(await page.locator('video').count(), 0)
      assert.equal(await page.evaluate(() => window.__camaras), 0)
      const pausa = page.getByRole('button', { name: 'Pausar modelo y voz', exact: true })
      if (await pausa.count()) await pausa.click()
    }
    await abrir()
    for (let id = 1; id <= 4; id++) {
      await page.getByRole('button', { name: id === 1 ? 'No puedo escanear · Ver en 3D' : 'Cambiar estación', exact: true }).click()
      await page.getByRole('dialog').getByRole('button', { name: new RegExp(`Estación ${id}:`) }).click()
      await listo()
      assert.equal(await page.evaluate(() => window.__eventos.at(-1).tipo), 'manual')
      assert.equal(await page.evaluate(() => window.__eventos.at(-1).id), id)
      await page.getByRole('button', { name: 'Etapa siguiente', exact: true }).click()
      await page.getByRole('button', { name: 'Información de esta etapa', exact: true }).click()
      await page.getByText('Observa de cerca', { exact: true }).waitFor()
      await page.keyboard.press('Escape')
      await page.screenshot({ path: `${salida}/sin-qr-e${id}.png` })
      resultado.casos.push(`Estación ${id}: modelo real desde caché, etapas y ficha; sin cámara ni detección QR`)
    }
    const pasaporte = await page.evaluate(() => new Promise((resolve, reject) => {
      const r = indexedDB.open('angostura-visitante-v1', 1)
      r.onsuccess = () => {
        const q = r.result.transaction('pasaporte').objectStore('pasaporte').get('actual')
        q.onsuccess = () => resolve(q.result)
        q.onerror = reject
      }
    }))
    assert.ok(!pasaporte || pasaporte.estacionesVisitadas.length === 0)
    resultado.casos.push('Modo libre no escribe visitas ni insignias')
    for (const [width, height] of [[320, 640], [800, 360], [1366, 768]]) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(250)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
      await page.screenshot({ path: `${salida}/diseno-${width}.png` })
    }
    await page.getByRole('combobox', { name: 'Idioma / Language' }).last().selectOption('en')
    await page.getByRole('button', { name: 'Change station', exact: true }).waitFor()
    resultado.casos.push('Controles traducidos y sin desbordamiento a 320, 800 y 1366 px')
    await page.getByRole('combobox', { name: 'Idioma / Language' }).last().selectOption('es')
    await abrir('guiado')
    await page.getByRole('button', { name: 'No puedo escanear · Ver en 3D', exact: true }).click()
    await listo()
    await page.waitForFunction(() => window.__eventos.some(e => e.tipo === 'manual'))
    await page.waitForTimeout(300)
    const progreso = await page.evaluate(() => new Promise((resolve) => {
      const r = indexedDB.open('angostura-visitante-v1', 1)
      r.onsuccess = () => {
        const q = r.result.transaction('pasaporte').objectStore('pasaporte').get('actual')
        q.onsuccess = () => resolve(q.result)
      }
    }))
    assert.deepEqual(progreso.estacionesVisitadas, [1])
    assert.deepEqual(progreso.insignias, {})
    resultado.casos.push('Modo guiado registra una visita manual, sin inventar reconocimiento ni insignia')
    await page.getByRole('button', { name: 'Volver a escanear QR', exact: true }).click()
    await page.getByText('Permite el acceso a la cámara en tu navegador y vuelve a intentarlo.', { exact: true }).waitFor({ timeout: 60000 })
    assert.equal(await page.evaluate(() => window.__camaras), 1)
    await page.getByRole('button', { name: 'No puedo escanear · Ver en 3D', exact: true }).click()
    await page.getByRole('button', { name: 'Etapa siguiente', exact: true }).waitFor({ timeout: 60000 })
    assert.equal(await page.evaluate(() => window.__camaras), 1)
    assert.ok((await page.evaluate(() => window.__eventos)).every(e => e.tipo === 'manual'))
    resultado.casos.push('Recuperación en 3D después de denegar la cámara; sin nuevas solicitudes de permiso')
    assert.deepEqual(resultado.errores, [])
    resultado.ok = true
    console.log(JSON.stringify(resultado))
  } catch (error) {
    resultado.ok = false
    resultado.error = String(error)
    console.error(error)
    process.exitCode = 1
  } finally {
    fs.writeFileSync(`${salida}/resultado.json`, JSON.stringify(resultado, null, 2))
    await browser?.close()
    if (server?.pid) await new Promise(resolve => spawn('taskkill', ['/PID', String(server.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' }).on('close', resolve))
    fs.unlinkSync(fixture)
  }
})()
