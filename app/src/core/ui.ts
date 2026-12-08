/*
 * Tabboz Simulator - porting TypeScript. Licenza GNU GPL v3 o successiva.
 * Versione 2026 (riscrittura TypeScript, interfaccia touch, web/iOS/Android, correzioni)
 * (C) 2026 Andrea Guglielmo — https://github.com/darkhim/tabboz
 *
 * Mini "window manager" in stile Windows 9x: finestre modali impilate e
 * MessageBox asincrona. Sostituisce DialogBox()/MessageBox() di Win16:
 * dove il C bloccava, qui si usa `await`.
 */

import { vibra } from './piattaforma';

export type Figlio = Node | string | number | null | undefined | false;

type Props<K extends keyof HTMLElementTagNameMap> = Partial<
  Omit<HTMLElementTagNameMap[K], 'style' | 'className'>
> & { class?: string; style?: string };

/** Crea un elemento DOM: h('div', { class: 'col' }, figlio1, 'testo', ...) */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props?: Props<K> | null,
  ...figli: (Figlio | Figlio[])[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined) continue;
      if (k === 'class') el.className = String(v);
      else if (k === 'style') el.setAttribute('style', String(v));
      else (el as unknown as Record<string, unknown>)[k] = v;
    }
  }
  for (const f of figli.flat()) {
    if (f === null || f === undefined || f === false) continue;
    el.append(f instanceof Node ? f : String(f));
  }
  return el;
}

/** Immagine con rendering "pixelato" (grafica originale a bassa risoluzione). */
export function img(src: string, alt = '', cls = ''): HTMLImageElement {
  return h('img', { src, alt, class: `px ${cls}`.trim(), draggable: false });
}

/** Finestre (strati) con un gestore in corso; `globale` vale per i pulsanti fuori da ogni finestra. */
const occupati = new WeakSet<object>();
const globale = {};

/**
 * Pulsante. Il gestore puo' essere asincrono: finche' non termina, gli altri
 * pulsanti della STESSA finestra ignorano i click (come un dialogo modale
 * Win16). Le finestre figlie aperte dal gestore restano utilizzabili.
 */
let dopoAzione: () => void = () => undefined;

/** Registra una funzione da chiamare dopo ogni azione completata di un pulsante. */
export function impostaDopoAzione(f: () => void): void {
  dopoAzione = f;
}

export function pulsante(
  etichetta: Figlio | Figlio[],
  onClick: () => void | Promise<void>,
  cls = '',
): HTMLButtonElement {
  const b = h('button', { type: 'button', class: cls }, ...[etichetta].flat());
  b.addEventListener('click', () => {
    const chiave = b.closest('.strato') ?? globale;
    if (occupati.has(chiave)) return;
    vibra();
    occupati.add(chiave);
    void Promise.resolve()
      .then(onClick)
      .then(() => dopoAzione())
      .catch((e) => console.error(e))
      .finally(() => {
        occupati.delete(chiave);
      });
  });
  return b;
}

/** Coppia etichetta + valore in riquadro incassato; `.set()` aggiorna il valore. */
export interface Campo {
  el: HTMLElement;
  set(testo: string | number): void;
}

export function campo(etichetta: string, valore: string | number = ''): Campo {
  const v = h('span', { class: 'campo-valore' }, String(valore));
  const el = h('div', { class: 'campo' }, h('span', { class: 'campo-etichetta' }, etichetta), v);
  return { el, set: (t) => (v.textContent = String(t)) };
}

// ---------------------------------------------------------------------------
// Finestre
// ---------------------------------------------------------------------------

export interface Finestra<T> {
  /** elemento .window */
  el: HTMLElement;
  /** contenitore del contenuto (.window-body) */
  body: HTMLElement;
  /** cambia il titolo */
  setTitle(t: string): void;
  /** chiude la finestra risolvendo la Promise di apriFinestra */
  close(result?: T): void;
}

export interface OpzioniFinestra<T> {
  title: string;
  /** URL di un'icona 32x32 mostrata nella barra del titolo */
  icon?: string;
  /** mostra la X nella barra del titolo (default true) */
  closable?: boolean;
  /** classi CSS aggiuntive per .window */
  class?: string;
  build(win: Finestra<T>): void;
  /** chiamata quando l'utente preme la X; default: win.close() */
  onCloseRequest?(win: Finestra<T>): void | Promise<void>;
}

function desktop(): HTMLElement {
  return document.getElementById('desktop') ?? document.body;
}

/**
 * Apre una finestra modale sopra le altre. La Promise si risolve quando
 * viene chiamato `win.close(result)`.
 */
export function apriFinestra<T = void>(opts: OpzioniFinestra<T>): Promise<T | undefined> {
  return new Promise((resolve) => {
    const titolo = h('div', { class: 'title-bar-text' }, opts.title);
    const controlli = h('div', { class: 'title-bar-controls' });
    const body = h('div', { class: 'window-body' });
    const el = h(
      'div',
      { class: `window ${opts.class ?? ''}`.trim() },
      h('div', { class: 'title-bar' }, opts.icon ? img(opts.icon, '', 'title-icon') : null, titolo, controlli),
      body,
    );
    el.setAttribute('role', 'dialog');
    const strato = h('div', { class: 'strato' }, el);
    let chiusa = false;
    let sotto: HTMLElement | null = null;
    let fuocoPrima: HTMLElement | null = null;
    const win: Finestra<T> = {
      el,
      body,
      setTitle: (t) => (titolo.textContent = t),
      close(result) {
        if (chiusa) return;
        chiusa = true;
        strato.remove();
        // La finestra sotto torna utilizzabile e riprende il fuoco della tastiera.
        if (sotto) {
          sotto.inert = false;
          (fuocoPrima?.isConnected ? fuocoPrima : (sotto.querySelector('button') as HTMLElement | null))?.focus();
        }
        resolve(result);
      },
    };
    if (opts.closable !== false) {
      const x = pulsante('', () => (opts.onCloseRequest ? opts.onCloseRequest(win) : win.close()));
      x.setAttribute('aria-label', 'Close');
      controlli.append(x);
    }
    opts.build(win);
    // Finestra modale: quella sotto non deve ricevere tocchi ne' il Tab della tastiera.
    const strati = desktop().querySelectorAll(':scope > .strato');
    sotto = (strati[strati.length - 1] as HTMLElement | undefined) ?? null;
    fuocoPrima = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (sotto) sotto.inert = true;
    desktop().append(strato);
    ((el.querySelector('button.default:not(:disabled)') ?? el.querySelector('.window-body button:not(:disabled)')) as HTMLElement | null)?.focus();
  });
}

/** Preferenza "testo grande" (Special > Configuration). */
export function applicaTestoGrande(attivo: boolean): void {
  document.documentElement.classList.toggle('testo-grande', attivo);
}

/**
 * Tasto "indietro" (Android) / Esc: chiude la finestra in primo piano come se
 * si premesse la sua X. Le finestre senza X (domande Si'/No, logo) restano aperte.
 */
export function indietro(): void {
  const strati = desktop().querySelectorAll(':scope > .strato');
  const cima = strati[strati.length - 1];
  if (!cima) return;
  const menuAperto = cima.querySelector('.menu-titolo.aperto > span') as HTMLElement | null;
  if (menuAperto) {
    menuAperto.click();
    return;
  }
  (cima.querySelector('.title-bar-controls button[aria-label="Close"]') as HTMLElement | null)?.click();
}

// ---------------------------------------------------------------------------
// MessageBox (stesse costanti di Windows, per un porting meccanico)
// ---------------------------------------------------------------------------

export const MB_OK = 0x0;
export const MB_YESNO = 0x4;
export const MB_ICONHAND = 0x10;
export const MB_ICONSTOP = 0x10;
export const MB_ICONQUESTION = 0x20;
export const MB_ICONINFORMATION = 0x40;

export const IDOK = 1;
export const IDCANCEL = 2;
export const IDYES = 6;
export const IDNO = 7;

function iconaMessaggio(flags: number): HTMLElement | null {
  const tipo = flags & 0xf0;
  if (tipo === MB_ICONSTOP) return h('div', { class: 'mb-icona mb-stop' }, '✕');
  if (tipo === MB_ICONQUESTION) return h('div', { class: 'mb-icona mb-domanda' }, '?');
  if (tipo === MB_ICONINFORMATION) return h('div', { class: 'mb-icona mb-info' }, 'i');
  return null;
}

/** Equivalente asincrono di MessageBox(). Ritorna IDOK, IDYES o IDNO. */
export async function MessageBox(text: string, title: string, flags: number = MB_OK): Promise<number> {
  const siNo = (flags & 0xf) === MB_YESNO;
  const r = await apriFinestra<number>({
    title,
    class: 'messagebox',
    closable: !siNo,
    build(win) {
      win.body.append(
        h('div', { class: 'mb-corpo' }, iconaMessaggio(flags), h('p', { class: 'mb-testo' }, text)),
        h(
          'div',
          { class: 'mb-pulsanti' },
          siNo
            ? [
                pulsante('Sì', () => win.close(IDYES), 'default'),
                pulsante('No', () => win.close(IDNO)),
              ]
            : pulsante('OK', () => win.close(IDOK), 'default'),
        ),
      );
    },
  });
  return r ?? IDOK;
}

/** Pulsante OK standard che chiude la finestra. */
export function pulsanteOk<T>(win: Finestra<T>, etichetta = 'OK', result?: T): HTMLButtonElement {
  return pulsante(etichetta, () => win.close(result), 'default');
}
