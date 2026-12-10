import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const backend = process.env.JLPT_API_URL ?? 'http://127.0.0.1:8080'
const proxy = {
  '/api': backend,
  '/kana-strokes': backend,
  '/learning-audio': backend,
  '/swagger-ui': backend,
  '/webjars': backend,
}

export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
})
