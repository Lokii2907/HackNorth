import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The backend's CORS list allows port 5173 only, so fail loudly instead of moving.
  server: { port: 5173, strictPort: true },
})
