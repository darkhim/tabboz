/*
 * Tabboz Simulator
 * (C) Copyright 1997-2000 by Andrea Bonomi, Emanuele Caccialanza, Daniele Gazzarri
 * Porting TypeScript. Licenza GNU GPL v3 o successiva.
 * Versione 2026 (riscrittura TypeScript, interfaccia touch, web/iOS/Android, correzioni)
 * (C) 2026 Andrea Guglielmo — https://github.com/darkhim/tabboz
 */
import './styles.css';
import { SalvaTutto } from './core/state';
import { collegaIndietro, nativa } from './core/piattaforma';
import { h, indietro } from './core/ui';
import { InitTabboz, TabbozWndProc } from './game/principale';

/** Dimensioni logiche su cui e' disegnata l'interfaccia: telefono (una colonna)... */
const LARGHEZZA = 328;
const ALTEZZA = 500;
/** ...e schermi larghi (tablet in orizzontale, computer): finestra principale a due colonne. */
const LARGHEZZA_LARGA = 600;
const ALTEZZA_LARGA = 400;

function regolaZoom(): void {
  const w = window.innerWidth;
  const hh = window.innerHeight;
  const largo = w >= 700 && w / hh >= 1.25;
  document.documentElement.classList.toggle('largo', largo);
  const z = largo ? Math.min(w / LARGHEZZA_LARGA, hh / ALTEZZA_LARGA) : Math.min(w / LARGHEZZA, hh / ALTEZZA);
  document.documentElement.style.setProperty('--zoom', String(Math.max(1, Math.min(z, 2.5))));
}

async function avvia(): Promise<void> {
  for (;;) {
    await InitTabboz();
    await TabbozWndProc();
    // Uscita: come su Windows 95, ora si puo' spegnere il computer.
    await new Promise<void>((riparti) => {
      const schermo = h(
        'div',
        { class: 'spento' },
        h('p', null, "Ora e' possibile spegnere il computer."),
        h('small', null, 'Tocca per riavviare il Tabboz Simulator'),
      );
      schermo.addEventListener('click', () => {
        schermo.remove();
        riparti();
      });
      document.getElementById('desktop')!.append(schermo);
    });
  }
}

regolaZoom();
window.addEventListener('resize', regolaZoom);
collegaIndietro(indietro);
// Su mobile l'app puo' essere chiusa senza preavviso: salva quando va in background.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') SalvaTutto();
});
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  void navigator.serviceWorker
    .register('./sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then((reg) => {
      // File gia' caricati prima che il worker fosse attivo (bundle, CSS, font, immagini).
      const url = performance.getEntriesByType('resource').map((r) => r.name);
      reg.active?.postMessage({ tipo: 'precache', url });
    })
    .catch(() => undefined);
}
/*
 * Avviso di aggiornamento: un'app web installata puo' restare aperta per giorni
 * sulla versione vecchia. Si confronta la versione compilata con quella sul
 * server; se e' cambiata compare una barra che ricarica la pagina.
 * (Le app native contengono gia' i propri file: niente controllo.)
 */
declare const __APP_BUILD__: string;
let avvisato = false;
async function controllaAggiornamento(): Promise<void> {
  if (avvisato || nativa || !import.meta.env.PROD) return;
  try {
    const r = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return;
    const { version, build } = (await r.json()) as { version?: unknown; build?: unknown };
    if (typeof build !== 'string' || build === __APP_BUILD__ || avvisato) return;
    avvisato = true;
    const quale = typeof version === 'string' ? ` (${version.replace(/\.0$/, '')})` : '';
    const barra = h('button', { type: 'button', class: 'aggiornamento' }, `Nuova versione${quale} disponibile — tocca per aggiornare`);
    barra.addEventListener('click', () => {
      SalvaTutto();
      location.reload();
    });
    document.body.append(barra);
  } catch {
    /* offline: si riprova la prossima volta */
  }
}
void controllaAggiornamento();
// Una scheda lasciata aperta in primo piano non cambia mai visibilita': si
// controlla anche a intervalli e quando la finestra torna attiva.
setInterval(() => void controllaAggiornamento(), 5 * 60 * 1000);
window.addEventListener('focus', () => void controllaAggiornamento());
window.addEventListener('pageshow', () => void controllaAggiornamento());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void controllaAggiornamento();
});

void avvia();
