import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import schoolApi from './server/local-api.cjs';
import viteCompression from 'vite-plugin-compression';

export default defineConfig({
  // Never expose provider credentials from legacy VITE_* entries.
  envPrefix: ['VITE_SUPABASE_URL','VITE_SUPABASE_ANON_KEY'],
  plugins: [
    schoolApi,
    react(),
    // Compresión Gzip pre-calculada
    viteCompression({ algorithm: 'gzip', ext: '.gz' }),
    // Compresión Brotli ultra-eficiente
    viteCompression({ algorithm: 'brotliCompress', ext: '.br' })
  ],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      }
    }
  },
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/framer-motion') || id.includes('node_modules/lucide-react')) {
            return 'vendor-ui';
          }
          if (id.includes('node_modules/@supabase')) {
            return 'vendor-supabase';
          }
          if (id.includes('node_modules/jspdf') || id.includes('node_modules/html2canvas') || id.includes('node_modules/xlsx')) {
            return 'vendor-pdf-excel';
          }
        }
      }
    }
  }
});
