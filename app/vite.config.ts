import { defineConfig } from 'vite';

// base relativa: funziona su GitHub Pages, in sottocartelle e dentro Capacitor.
export default defineConfig({
  base: './',
  // cssMinify disattivato: 98.css contiene una media query che lightningcss rifiuta.
  build: { outDir: 'dist', target: 'es2022', cssMinify: false },
});
