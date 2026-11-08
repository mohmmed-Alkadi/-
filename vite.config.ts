import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Never replace a running page's caches behind its back. A new worker
      // waits until the user accepts the in-app update prompt (or fully closes
      // the PWA), which prevents stale index.html + deleted chunk white screens.
      registerType: 'prompt',
      // Registration is handled by useRegisterSW in the app (update banner).
      injectRegister: false,
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png', 'images/*.jpg'],
      manifest: {
        name: "فزعة أخوك — مساعد الطبخ العائلي",
        short_name: 'فزعة أخوك',
        description: 'لا تشيلي هم المطبخ.. فزعة أخوك معك خطوة بخطوة!',
        lang: 'ar',
        dir: 'rtl',
        theme_color: '#70452E',
        background_color: '#FFF8EF',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        scope: '/',
        categories: ['food', 'lifestyle', 'utilities'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,jpg,webp,ico}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        // Explicit for clarity: a waiting worker only activates after the user
        // presses "تحديث الآن" (updateServiceWorker sends SKIP_WAITING).
        skipWaiting: false,
        // Once the user approves, the new worker must take control of the open
        // page so the workbox "controlling" listener reloads it cleanly.
        clientsClaim: true,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\//,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-font-styles' },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  server: { port: 5173, host: '127.0.0.1' },
  preview: { port: 4173, host: '127.0.0.1' },
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          data: ['dexie', 'dexie-react-hooks', 'zod'],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    css: false,
    // Focus/typing tests can take longer than 5s on slower Windows machines.
    // This only raises the timeout; no assertion is relaxed.
    testTimeout: 15000,
  },
});
