import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'
import { saveAssignmentPlugin } from './server/saveAssignmentPlugin'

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
    saveAssignmentPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'avatars/child-avatar.jpg'],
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
        navigateFallbackDenylist: [/\/data\//, /\/games\//],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/data/') && url.pathname.endsWith('.json'),
            handler: 'NetworkOnly',
          },
        ],
      },
    }),
  ],
  server: {
    host: true,
    port: 5173,
  },
  preview: {
    host: true,
    port: 4173,
  },
})
