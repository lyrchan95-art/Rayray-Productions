import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Relative base: the same build runs from a sub-folder, a web host or a Capacitor shell.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), !process.env.VITE_EMBED && VitePWA({
    registerType: 'autoUpdate',
    workbox: { globPatterns: ['**/*.{js,css,html,webp,png,woff2}'], maximumFileSizeToCacheInBytes: 4e6 },
    manifest: {
      name: 'bento! Sticker Lunch Lab', short_name: 'bento!', description: 'Design a lunchbox with food stickers, then make it real.',
      display: 'standalone', orientation: 'portrait', background_color: '#FBF3E8', theme_color: '#FBF3E8', start_url: './', scope: './',
      icons: [192, 512].map(s => ({ src: `icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })).concat([{ src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' } as never]),
    },
  })],
})
