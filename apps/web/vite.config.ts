import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

function resolveBase() {
  if (process.env.VITE_BASE) {
    const value = process.env.VITE_BASE
    return value.endsWith('/') ? value : `${value}/`
  }
  const repo = process.env.GITHUB_REPOSITORY || ''
  if (repo.endsWith('/kidpal')) return '/kidpal/'
  return '/'
}

const base = resolveBase()

export default defineConfig({
  base,
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: '小伴学 KidPal',
        short_name: '小伴学',
        description: '家庭伴学：今日作业、学习计时与积分奖励',
        lang: 'zh-CN',
        start_url: `${base}child`,
        scope: base,
        display: 'standalone',
        orientation: 'any',
        background_color: '#fff4df',
        theme_color: '#7ec8ff',
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        navigateFallback: `${base}index.html`,
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,woff2}'],
        navigateFallbackDenylist: [/\/data\//],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/data/') && url.pathname.endsWith('.json'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'kidpal-public-json',
              networkTimeoutSeconds: 4,
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 60 * 10,
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  server: {
    port: 5173,
  },
  preview: {
    port: 4173,
  },
})
