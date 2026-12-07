import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const backendTarget = globalThis.process?.env?.VITE_BACKEND_URL || 'http://127.0.0.1:5000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: backendTarget,
        changeOrigin: true,
      },
    },
  },
})
