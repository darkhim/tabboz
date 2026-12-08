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
/** Suono chiesto prima che il browser permettesse l'audio (es. il jingle del logo). */
let inAttesa: number | null = null;

function suona(n: number): Promise<void> {
  let a = cacheAudio.get(n);
  if (!a) {
    a = new Audio(`${BASE}wavs/tabs${String(n).padStart(4, '0')}.wav`);
    cacheAudio.set(n, a);
  }
  a.volume = Math.max(0, Math.min(1, G.volume / 100));
  a.currentTime = 0;
  return a.play();
}

/**
 * Suona l'effetto numero `n` (file tabsNNNN.wav). Controlla da sola
 * `sound_active`, quindi i moduli non devono ripetere il test.
 *
 * I browser (iPhone in particolare) non lasciano partire l'audio prima del
 * primo tocco: in quel caso il suono viene tenuto da parte e parte al primo tocco.
 */
export function TabbozPlaySound(n: number): void {
  if (!G.sound_active || G.volume <= 0 || typeof Audio === 'undefined') return;
  void suona(n).catch((e: unknown) => {
    // NotAllowedError = autoplay bloccato; altri errori = file mancante: si prosegue in silenzio.
    if (e instanceof DOMException && e.name === 'NotAllowedError') inAttesa = n;
  });
}

if (typeof document !== 'undefined') {
  // Su touch il permesso arriva con pointerup/click, non con pointerdown: si
  // riprova a ogni gesto e il suono resta in attesa finche' non parte davvero.
  const riprova = (): void => {
    if (inAttesa === null) return;
    const n = inAttesa;
    if (!G.sound_active || G.volume <= 0) {
      inAttesa = null;
      return;
    }
    void suona(n).then(
      () => {
        if (inAttesa === n) inAttesa = null;
      },
      () => undefined,
    );
  };
  for (const ev of ['pointerup', 'click', 'keydown']) document.addEventListener(ev, riprova, true);
}
