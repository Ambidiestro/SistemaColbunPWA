import { fileURLToPath } from 'node:url'

export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    '@vite-pwa/nuxt'
  ],
  ssr: false,

  devtools: { enabled: true },

  app: {
    head: {
      meta: [{ name: 'theme-color', content: '#0f172a' }],
      link: [
        { rel: 'manifest', href: '/manifest.webmanifest' },
        { rel: 'apple-touch-icon', href: '/icons/apple-touch-icon.png' },
        { rel: 'icon', type: 'image/png', href: '/icons/pwa-192.png' }
      ]
    }
  },
  css: ['~/assets/css/main.css'],
  ui: { fonts: false },

  routeRules: {
    '/': { prerender: true },
    '/sw.js': { headers: { 'cache-control': 'no-cache' } },
    '/manifest.webmanifest': { headers: { 'cache-control': 'no-cache' } },
    '/admin/**': { headers: { 'cache-control': 'no-store' } },
    '/admin': { headers: { 'cache-control': 'no-store' } },
    '/api/**': { headers: { 'cache-control': 'no-store' } }
  },
  compatibilityDate: '2026-06-30',
  nitro: { preset: 'node-server' },

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs'
      }
    }
  },

  pwa: {
    strategies: 'injectManifest',
    srcDir: fileURLToPath(new URL('./service-worker/', import.meta.url)),
    filename: 'sw.js',
    scope: '/',
    registerType: 'prompt',
    client: { installPrompt: true },
    injectManifest: {
      globPatterns: ['**/*.{js,css,html,json,webmanifest,png,svg,ico,wasm,woff2}'],
      globIgnores: [
        'admin/**', 'api/**', 'vendor/**', '**/*.map',
        'images/quibar-v1.png', // Versión estática anterior; el visor usa el atlas de gestos.
        '**/aframe-master.min.*.js', '**/mindar-image-aframe.prod.*.js'
      ],
      // Límite por archivo; no sustituye la medición del peso inicial total.
      maximumFileSizeToCacheInBytes: 3 * 1024 * 1024
    },
    // Única fuente: public/manifest.webmanifest, copiado también al contenedor.
    manifest: false
  }
})
