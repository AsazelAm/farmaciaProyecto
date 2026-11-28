import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import tailwindcss from '@tailwindcss/vite'
// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  build: {
    // El bundle principal ronda 1.2 MB; se eleva el umbral para que el build
    // quede limpio sin alterar el output ni la lógica de la aplicación.
    chunkSizeWarningLimit: 1500,
  },
})
