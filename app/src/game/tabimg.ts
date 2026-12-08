/*
 * Tabboz Simulator, (C) 1997-2000 Andrea Bonomi, Emanuele Caccialanza,
 * Daniele Gazzarri — porting TypeScript, licenza GNU GPL v3 o successiva.
 * Versione 2026 (riscrittura TypeScript, interfaccia touch, web/iOS/Android, correzioni)
 * (C) 2026 Andrea Guglielmo — https://github.com/darkhim/tabboz
 *
 * File C di origine: tabimg.c
 * (Iniziato il 26 Febbraio 1999 - funzioni x la visualizzazione delle immagini.
 *  1 Giugno 1999 - Conversione Tabbozzo -> Tabbozza)
 *
 * Tutta la parte GDI (palette, maschere di trasparenza, DC) non serve: le PNG
 * hanno gia' il giallo (255,255,0) trasparente.
 */
import { G, flags } from '../core/state';
import { bmp, TabbozPlaySound } from '../core/util';
import { h, MessageBox, MB_OK, MB_ICONQUESTION, MB_ICONINFORMATION } from '../core/ui';
import { Giorno } from './tempo';
import { PersonalInfo } from './altro';

const IMG_SIZEX = 143;
const IMG_SIZEY = 275;
const IMG_X_INC = 10;
const IMG_Y_INC = 0;

/* Un solo click alla volta (i dialoghi Win16 erano modali) */
let occupato = false;

function alClick(el: HTMLElement, gestore: (e: MouseEvent) => void | Promise<void>): void {
  el.addEventListener('click', (e) => {
    if (occupato) return;
    occupato = true;
    void Promise.resolve()
      .then(() => gestore(e))
      .catch((err) => console.error(err))
      .finally(() => {
        occupato = false;
      });
  });
}

/*********************************************************************/
/* Classe BMPView: la figura del tabbozzo nella finestra principale  */
/*********************************************************************/

/**
 * Al click (WM_LBUTTONDOWN) il C faceva `DialogBox(PERSONALINFO, PersonalInfo); AggiornaPrincipale(hWndMain);`:
 * qui si apre PersonalInfo (o `onClick`, se passato) e poi si emette l'evento DOM `tabboz-aggiorna`
 * sull'elemento, che la finestra principale usa per aggiornarsi.
 */
export function creaBMPView(onClick?: () => void | Promise<void>): { el: HTMLElement; ridisegna(forza?: boolean): void } {
  const el = h('div', {
    class: 'bmpview',
    style: `position: relative; overflow: hidden; flex: none; width: ${IMG_SIZEX}px; height: ${IMG_SIZEY}px`,
  });

  function disegna(id: number, x: number, y: number): void {
    const i = h('img', { src: bmp(id), alt: '', draggable: false });
    i.setAttribute(
      'style',
      `position: absolute; left: ${x}px; top: ${y}px; max-width: none; image-rendering: pixelated; pointer-events: none`,
    );
    /* LoadBitmap fallita (risorsa inesistente): nell'originale non veniva disegnato nulla */
    i.addEventListener('error', () => i.remove());
    el.append(i);
  }

  /* WMCreate + WMPaint */
  function carica(): void {
    flags.TabbozRedraw = 0; // Visto che sta venendo caricato ora, non necessita di essere caricato ancora...
    el.replaceChildren();

    let pantaloni: number, testa: number, sfondo: number, giubbotto: number, scarpe: number;
    if (G.sesso === 'M') {
      pantaloni = G.current_pantaloni + 1520;
      testa = G.current_testa + 1390;
      sfondo = 1560;
      giubbotto = G.current_gibbotto + 1500;
      scarpe = G.current_scarpe + 1540;
    } else {
      pantaloni = G.current_pantaloni + 1525;
      testa = G.current_testa + 1370;
      sfondo = 1561;
      giubbotto = G.current_gibbotto + 1507;
      scarpe = G.current_scarpe + 1540;
    }

    // Mantenere l' ordine !!!
    disegna(sfondo, 0, 0);

    if (G.sesso === 'M') disegna(pantaloni, 18 + IMG_X_INC, 93 + IMG_Y_INC);
    else disegna(pantaloni, 23 + IMG_X_INC, 120 + IMG_Y_INC);

    disegna(scarpe, -16 + IMG_X_INC, 205 + IMG_Y_INC);

    if (G.sesso === 'M') {
      disegna(giubbotto, -30 + IMG_X_INC, 18 + IMG_Y_INC);
      disegna(testa, 32 + IMG_X_INC, 3 + IMG_Y_INC);
    } else {
      disegna(giubbotto, -27 + IMG_X_INC, 39 + IMG_Y_INC);
      disegna(testa, 30 + IMG_X_INC, 1 + IMG_Y_INC);
    }
  }

  /* WM_CREATE */
  carica();

  /* WM_LBUTTONDOWN */
  alClick(el, async () => {
    if (onClick) {
      await onClick();
    } else {
      /* Display Personal Information box. */
      await PersonalInfo();
    }
    /* AggiornaPrincipale(hWndMain): la finestra principale ascolta questo evento */
    el.dispatchEvent(new CustomEvent('tabboz-aggiorna'));
  });

  return {
    el,
    /* WM_PAINT: ridisegna solo se TabbozRedraw e' impostato (o se `forza`) */
    ridisegna(forza = false): void {
      if (!flags.TabbozRedraw && !forza) return;
      carica();
    },
  };
}

/*********************************************************************/
/* Classe BMPTipa: disegno della tipa... 6 Maggio 1999               */
/*********************************************************************/

const TIPA_SIZEX = 200;
const TIPA_SIZEY = 130;

/**
 * `onAggiorna` viene invocata dove il C chiamava `AggiornaTipa(tipahDlg)`.
 */
export function creaBMPTipa(onAggiorna: () => void | Promise<void>): { el: HTMLElement; ridisegna(): void } {
  const figura = h('img', { alt: '', draggable: false, class: 'px bmptipa' });

  /* WMTipaCreate + WMTipaPaint */
  function ridisegna(): void {
    const src = bmp(G.current_tipa + 1204);
    if (figura.getAttribute('src') !== src) figura.setAttribute('src', src);
  }
  ridisegna();

  /* WM_LBUTTONDOWN */
  alClick(figura, async (e) => {
    /* Coordinate del click riportate alla bitmap originale (l'immagine puo' essere scalata) */
    const r = figura.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const x = Math.floor(((e.clientX - r.left) * (figura.naturalWidth || TIPA_SIZEX)) / r.width);
    const y = Math.floor(((e.clientY - r.top) * (figura.naturalHeight || TIPA_SIZEY)) / r.height);

    if (
      (x >= 138 && x <= 170 && y >= 50 && y <= 65) || // Coordinate Tette
      (x >= 104 && x <= 136 && y >= 78 && y <= 166) // Coordinate Culo
    ) {
      // Palpatina...
      if (G.Rapporti < 0) {
        /* (nell'originale questo ramo e' commentato: non succede nulla) */
      } else if (G.Rapporti < 20 + Math.trunc(G.FigTipa / 2)) {
        // + e' figa, - te la da' (perla di saggezza)
        TabbozPlaySound(604);
        await MessageBox('Brutto porco, che cazzo tocchi ?', 'Palpatina...', MB_OK);
        if (G.Rapporti > 5) G.Rapporti -= 3;
        await onAggiorna();
      } else if (G.Rapporti < 30 + Math.trunc(G.FigTipa / 2)) {
        await MessageBox(
          'Dai, smettila... Voi uomini pensato solo a quello...',
          'Palpatina...',
          MB_OK | MB_ICONQUESTION,
        );
      } else {
        await MessageBox('Mmhhhhhhhh.........', 'Palpatina...', MB_OK | MB_ICONINFORMATION);
        /* (#ifdef WONTFIX non attivo: nessuna modifica a Rapporti) */
        await Giorno();
        await onAggiorna();
      }
    }
  });

  return { el: figura, ridisegna };
}
