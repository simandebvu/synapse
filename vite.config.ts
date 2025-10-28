import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

const resolvePath = (path: string) => fileURLToPath(new URL(path, import.meta.url))

// Plugin to copy PDF.js worker to public directory
const copyPdfWorker = () => ({
  name: 'copy-pdf-worker',
  buildStart() {
    try {
      const workerSrc = resolvePath('./node_modules/pdfjs-dist/build/pdf.worker.min.mjs')
      const workerDest = resolvePath('./public/pdf.worker.min.mjs')

      // Ensure public directory exists
      mkdirSync(dirname(workerDest), { recursive: true })

      // Copy worker file
      copyFileSync(workerSrc, workerDest)
      console.log('✓ PDF.js worker copied to public directory')
    } catch (error) {
      console.warn('Failed to copy PDF.js worker:', error)
    }
  }
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), copyPdfWorker()],
  resolve: {
    alias: {
      '@': resolvePath('./src'),
      'framer-motion': resolvePath('./src/lib/motion.tsx'),
    },
  },
  server: {
    port: 5173,
    host: '0.0.0.0',
  },
  build: {
    rollupOptions: {
      output: {
        // Ensure worker files are not bundled
        manualChunks: undefined,
      },
    },
  },
})
