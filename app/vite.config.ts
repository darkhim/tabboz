import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const versione = (JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }).version;

// base relativa: funziona su GitHub Pages, in sottocartelle e dentro Capacitor.
export default defineConfig({
  base: './',
  // Versione del pacchetto, confrontata con public/version.json per l'avviso di aggiornamento.
  define: { __APP_VERSION__: JSON.stringify(versione) },
  // cssMinify disattivato: 98.css contiene una media query che lightningcss rifiuta.
  build: { outDir: 'dist', target: 'es2022', cssMinify: false },
});
