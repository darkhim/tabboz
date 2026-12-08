/*
 * Tabboz Simulator
 * Versione 2026 (riscrittura TypeScript, interfaccia touch, web/iOS/Android, correzioni)
 * (C) 2026 Andrea Guglielmo — https://github.com/darkhim/tabboz
 * Licenza GNU GPL v3 o successiva.
 *
 * Funzioni che dipendono dalla piattaforma: vibrazione, tasto "indietro" di
 * Android, condivisione/scaricamento di file. Nel browser degradano senza errori.
 */
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

export const nativa = Capacitor.isNativePlatform();

/** Piccola vibrazione al tocco di un pulsante (solo nelle app native). */
export function vibra(): void {
  if (!nativa) return;
  void Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
}

/**
 * Collega il tasto "indietro" di Android e il tasto Esc della tastiera a
 * `indietro`, che deve chiudere la finestra in primo piano.
 */
export function collegaIndietro(indietro: () => void): void {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') indietro();
  });
  if (nativa) void App.addListener('backButton', indietro).catch(() => undefined);
}

/**
 * Consegna un file di testo all'utente: foglio di condivisione dove esiste
 * (iOS, Android recenti), altrimenti download. Ritorna false se nessuno dei due
 * metodi e' disponibile (in quel caso il chiamante offre il copia-incolla).
 */
export async function consegnaFile(nome: string, testo: string): Promise<boolean> {
  try {
    const file = new File([testo], nome, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: nome });
      return true;
    }
  } catch (e) {
    // L'utente ha chiuso il foglio di condivisione: non e' un errore.
    if (e instanceof DOMException && e.name === 'AbortError') return true;
  }
  if (nativa) return false; // nelle WebView native il download diretto non funziona
  try {
    const url = URL.createObjectURL(new Blob([testo], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

/** Copia negli appunti. Ritorna false se il dispositivo lo impedisce. */
export async function copiaTesto(testo: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(testo);
    return true;
  } catch {
    return false;
  }
}
