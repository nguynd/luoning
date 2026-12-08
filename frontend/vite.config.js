import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// FE goi "/api" (cung dia chi voi trang). Luc dev, Vite chuyen tiep sang backend.
// Doi backend sang cong khac: VITE_BACKEND=http://localhost:8081 npm run dev
const backend = process.env.VITE_BACKEND ?? 'http://localhost:8080'
const proxy = { '/api': { target: backend, changeOrigin: true } }

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy },
  // "npm run preview" (chay thu ban build) cung can proxy nhu dev
  preview: { proxy },
})
