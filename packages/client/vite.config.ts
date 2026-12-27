import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@components': path.resolve(__dirname, './src/components'),
      '@game': path.resolve(__dirname, './src/game'),
      '@draft': path.resolve(__dirname, './src/draft'),
      '@utils': path.resolve(__dirname, './src/utils'),
    },
  },
  server: {
    // Recompiling must not reset a game in progress: open tabs keep the code they
    // loaded, and only a refresh picks up changes. `ws: false` also stops the tab
    // reloading itself when the dev server restarts.
    hmr: false,
    ws: false,
    host: true, // Listen on all interfaces for LAN access
    proxy: {
      '/socket.io': {
        target: 'http://localhost:3001',
        ws: true,
      },
    },
  },
})
