import { existsSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// public/version.json viene scritto da scripts/sync-assets.mjs prima di ogni build.
const file = new URL('./public/version.json', import.meta.url);
const { build } = (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}) as { build?: string };

// base relativa: funziona su GitHub Pages, in sottocartelle e dentro Capacitor.
export default defineConfig({
  base: './',
  // Identificativo di questa build, confrontato con version.json per l'avviso di aggiornamento.
  define: { __APP_BUILD__: JSON.stringify(build ?? 'dev') },
  // cssMinify disattivato: 98.css contiene una media query che lightningcss rifiuta.
  build: { outDir: 'dist', target: 'es2022', cssMinify: false },
});
