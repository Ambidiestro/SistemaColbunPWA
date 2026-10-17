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
      link: [{ rel: 'manifest', href: '/manifest.webmanifest' }]
    }
  },
  css: ['~/assets/css/main.css'],
  ui: { fonts: false },

  routeRules: {
    '/': { prerender: true },
    '/sw.js': { headers: { 'cache-control': 'no-cache' } },
    '/admin/**': { headers: { 'cache-control': 'no-store' } },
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
    injectManifest: {
      globPatterns: ['**/*.{js,css,html,json,png,svg,ico,wasm,woff2}'],
      globIgnores: [
        'admin/**', 'api/**', 'vendor/**', '**/*.map',
        '**/aframe-master.min.*.js', '**/mindar-image-aframe.prod.*.js'
      ],
      // Límite por archivo; no sustituye la medición del peso inicial total.
      maximumFileSizeToCacheInBytes: 3 * 1024 * 1024
    },
    manifest: {
      id: '/',
      name: 'Angostura AR',
      short_name: 'Angostura',
      lang: 'es-CL',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      theme_color: '#0f172a',
      background_color: '#0f172a',
      // Pendiente: crear ambos PNG en public/icons/.
      icons: [
        { src: '/icons/pwa-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icons/pwa-512.png', sizes: '512x512', type: 'image/png' }
      ]
    }
  }
})
