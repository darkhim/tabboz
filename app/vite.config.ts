import { defineConfig } from 'vite';

// base relativa: funziona su GitHub Pages, in sottocartelle e dentro Capacitor.
export default defineConfig({
  base: './',
  build: { outDir: 'dist', target: 'es2022' },
});
