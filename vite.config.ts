import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

// Цвета берём из design/tokens.css (--color-bg).
const BG = '#FAF6F1'

export default defineConfig({
  base: '/cowishly/',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    rolldownOptions: {
      output: {
        // Библиотеки отдельно от кода приложения: после деплоя пересобирается только наш чанк.
        codeSplitting: {
          groups: [
            { name: 'supabase', test: /node_modules[\\/]@supabase/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|scheduler|cookie)[\\/]/ },
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: '/cowishly/',
        name: 'Cowishly',
        short_name: 'Cowishly',
        description: 'Желания, поездки и планы — на двоих',
        lang: 'ru',
        dir: 'ltr',
        start_url: '/cowishly/',
        scope: '/cowishly/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: BG,
        background_color: BG,
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        cleanupOutdatedCaches: true,
        // Только статика приложения. Запросы к Supabase не кэшируем.
        navigateFallback: 'index.html',
      },
    }),
  ],
})
