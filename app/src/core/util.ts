/*
 * Tabboz Simulator - porting TypeScript. Licenza GNU GPL v3 o successiva.
 * Versione 2026 (riscrittura TypeScript, interfaccia touch, web/iOS/Android, correzioni)
 * (C) 2026 Andrea Guglielmo — https://github.com/darkhim/tabboz
 * Funzioni di supporto equivalenti a quelle usate dal sorgente C.
 */
import strings from '../generated/strings.json';
import { G } from './state';

/** Equivalente di random(n) del Borland C: intero in [0, n-1]; 0 se n <= 0. */
export function random(n: number): number {
  n = Math.trunc(n);
  if (n <= 0) return 0;
  return Math.floor(Math.random() * n);
}

/** Equivalente di LoadString: stringa della tabella risorse originale. */
export function LoadString(id: number): string {
  return (strings as Record<string, string>)[String(id)] ?? '';
}

/** Mostra una cifra in lire (migliaia) o in euro, come l'originale. */
export function MostraSoldi(i: number): string {
  i = Math.trunc(i);
  if (G.euro) return `${Math.trunc(i / 2)}€`;
  if (i === 0) return '0 L.';
  return `${i}000 L.`;
}

const BASE = `${import.meta.env.BASE_URL}assets/`;

export function bmp(id: number): string {
  return `${BASE}bitmaps/${id}.png`;
}

export function icona(nome: string): string {
  return `${BASE}icons/${nome}.gif`;
}

const cacheAudio = new Map<number, HTMLAudioElement>();

/**
 * Suona l'effetto numero `n` (file tabsNNNN.wav). Controlla da sola
 * `sound_active`, quindi i moduli non devono ripetere il test.
 */
export function TabbozPlaySound(n: number): void {
  if (!G.sound_active || typeof Audio === 'undefined') return;
  let a = cacheAudio.get(n);
  if (!a) {
    a = new Audio(`${BASE}wavs/tabs${String(n).padStart(4, '0')}.wav`);
    cacheAudio.set(n, a);
  }
  a.currentTime = 0;
  void a.play().catch(() => {
    /* file mancante o autoplay bloccato: il gioco prosegue in silenzio */
  });
}
