import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'

const proxy = {
  '/api/learning': { target: 'http://127.0.0.1:8006', changeOrigin: true },
  '/api/v1': { target: 'http://127.0.0.1:4000', changeOrigin: true },
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy },
  preview: { proxy },
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
})
