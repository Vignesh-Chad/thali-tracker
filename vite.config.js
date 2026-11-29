import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages serves the app from /thali-tracker/; local dev serves it from /.
// Override with BASE_PATH=/ for other hosts.
export default defineConfig(({ command, isPreview }) => {
  const base = process.env.BASE_PATH ?? (command === 'build' || isPreview ? '/thali-tracker/' : '/');
  return {
    base,
    plugins: [
      react(),
      // Installable, works offline: every built file is cached on the phone,
      // and a new version is picked up automatically on the next open.
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.png', 'apple-touch-icon.png'],
        manifest: {
          name: 'Thali Tracker',
          short_name: 'Thali',
          description: 'Personal calorie and macro tracker for Indian home food',
          lang: 'en-IN',
          start_url: base,
          scope: base,
          display: 'standalone',
          background_color: '#f6f4ef',
          theme_color: '#f6f4ef',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: { globPatterns: ['**/*.{js,css,html,png,svg,webmanifest}'], navigateFallback: 'index.html' },
      }),
    ],
    // host: true lets your phone reach the dev server over home Wi-Fi.
    server: { host: true, port: 5173, strictPort: true },
    preview: { host: true, port: 4173, strictPort: true },
    test: { environment: 'node', include: ['tests/**/*.test.js'] },
  };
});
