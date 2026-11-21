import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://127.0.0.1:8787', '/media': 'http://127.0.0.1:8787' } },
  build: {
    rollupOptions: { input: { main: resolve(__dirname, 'index.html'), render: resolve(__dirname, 'render.html') } }
  }
})
