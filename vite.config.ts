
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  define: {
    // Inject the key, but fallback to an empty string so the app doesn't crash
    // and can show a helpful error message instead.
    'process.env.GEMINI_API_KEY': JSON.stringify(process.env.GEMINI_API_KEY || "")
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-ai': ['@google/genai'],
          'vendor-pdf': ['pdfjs-dist'],
          'vendor-ocr': ['tesseract.js'],
          'vendor-pdf-gen': ['jspdf']
        }
      },
      external: [
        '@capacitor/app',
        '@capacitor/core',
        '@capacitor/android'
      ]
    }
  }
});
