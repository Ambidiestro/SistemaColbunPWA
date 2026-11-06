import { clientsClaim, cacheNames } from 'workbox-core'
import {
  precacheAndRoute,
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  getCacheKeyForURL
} from 'workbox-precaching'
import { registerRoute, NavigationRoute } from 'workbox-routing'
import { CacheFirst } from 'workbox-strategies'
import { CacheableResponsePlugin } from 'workbox-cacheable-response'
import { RangeRequestsPlugin } from 'workbox-range-requests'

const ASSET_ORIGIN = 'https://assets.ambidiestro.dev'

clientsClaim()
const manifiesto = self.__WB_MANIFEST
precacheAndRoute(manifiesto)
cleanupOutdatedCaches()

// Nuxt transforma index.html en / dentro del manifiesto de precache.
registerRoute(new NavigationRoute(createHandlerBoundToURL('/'), {
  allowlist: [
    /^\/(?:\?.*)?$/,
    /^\/(?:estacion\/[1-4]|datos|pasaporte|descargas|privacidad)\/?(?:\?.*)?$/
  ]
}))

// Los motores se descargan al preparar el recorrido; no pesan en el precache inicial.
registerRoute(
  ({ url }) => url.origin === self.location.origin
    && /^\/_nuxt\/(aframe-master\.min|mindar-image-aframe\.prod)\.[^/]+\.js$/.test(url.pathname),
  new CacheFirst({
    cacheName: 'angostura-ar-runtime-v1',
    plugins: [new CacheableResponsePlugin({ statuses: [200] })]
  }),
  'GET'
)

// Usar URLs inmutables con hash: /ar/estacion-1/modelo.<hash>.glb.
registerRoute(
  ({ url }) =>
    url.origin === ASSET_ORIGIN
    && url.pathname.startsWith('/ar/')
    && /\.(glb|mind|webp|png|mp3)$/i.test(url.pathname),
  new CacheFirst({
    cacheName: 'angostura-assets-v1',
    fetchOptions: { mode: 'cors', credentials: 'omit' },
    plugins: [
      new CacheableResponsePlugin({ statuses: [200] }),
      new RangeRequestsPlugin()
    ]
  }),
  'GET'
)

// Los rangos offline requieren haber descargado antes el archivo completo.
// La UI debe confirmar la actualización fuera de una experiencia AR activa.
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    event.waitUntil(self.skipWaiting())
  }
  if (event.data?.type === 'VERIFY_OFFLINE' && event.ports[0]) {
    event.waitUntil((async () => {
      try {
        const cache = await caches.open(cacheNames.precache)
        const responses = await Promise.all(manifiesto.map(entry =>
          cache.match(getCacheKeyForURL(typeof entry === 'string' ? entry : entry.url))))
        event.ports[0].postMessage({ ok: responses.length > 0 && responses.every(r => r?.status === 200) })
      } catch {
        event.ports[0].postMessage({ ok: false })
      }
    })())
  }
})
