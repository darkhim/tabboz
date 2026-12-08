/*
 * Tabboz Simulator, (C) 1997-2000 Andrea Bonomi, Emanuele Caccialanza,
 * Daniele Gazzarri — porting TypeScript, licenza GNU GPL v3 o successiva.
 * Versione 2026 (riscrittura TypeScript, interfaccia touch, web/iOS/Android, correzioni)
 * (C) 2026 Andrea Guglielmo — https://github.com/darkhim/tabboz
 *
 * File C di origine: disco.c
 * (30 Maggio 1999 - Conversione Tabbozzo -> Tabbozza)
 */
import { G, ao } from '../core/state';
import { random, LoadString, MostraSoldi, icona, TabbozPlaySound } from '../core/util';
import { h, img, pulsante, campo, apriFinestra, MessageBox, MB_OK, MB_ICONINFORMATION } from '../core/ui';
import { DISCO } from '../core/costanti';
import { Evento } from './eventi';
import { nomoney } from './principale';

// Per una questione di svogliatezza del programmatore, nel C viene usata STSCOOTER
// anche x i vestiti e per le discoteche: qui i campi mantengono gli stessi nomi.
interface StDisco {
  speed: number; // 1=disco fuori porta - ci puoi arrivare solo se hai lo scooter...
  cc: number; // figosita' minima x entrare (selezione all' ingresso)
  xxx: number; // incremento reputazione
  fama: number; // incremento fama
  mass: number; // giorno di chiusura (1=lunedi',etc... - 0=nessuno) [24 marzo 1998]
  maneuver: number;
  prezzo: number; // costo
  stato: number;
  nome: string;
}

function d(
  speed: number, cc: number, xxx: number, fama: number, mass: number,
  maneuver: number, prezzo: number, stato: number, nome: string,
): StDisco {
  return { speed, cc, xxx, fama, mass, maneuver, prezzo, stato, nome };
}

export const DiscoMem: StDisco[] = [
  d(0, 0, 0, 0, 0, 0, 0, 0, '---'),
  d(0, 30, 2, 15, 1, 0, 36, 0, ''),
  d(0, 0, 1, 7, 4, 0, 26, 0, ''),
  d(0, 0, 1, 8, 1, 0, 30, 0, ''),
  d(0, 35, 3, 15, 1, 0, 36, 0, ''),
  d(0, 0, 2, 6, 3, 0, 26, 0, ''),
  d(0, 0, 2, 5, 2, 0, 22, 0, ''),
  d(0, 0, 3, 8, 1, 0, 30, 0, ''),
  d(1, 0, 2, 9, 7, 0, 36, 0, ''),
];

/** Etichette dei radio 101..108 della risorsa 4. */
const NomiDisco = ['Splush', 'QB', 'Spoking', 'Madame Close', 'Number 0', 'Spuce', 'Honeywood', 'Strap Line'];

let numdisco = 0;

//********************************************************************
// Routine per il pagamento della Discoteca.
//********************************************************************

async function PagaDisco(): Promise<void> {
  let Prezzo: number;

  if (numdisco !== 0) {
    if (DiscoMem[numdisco].speed === 1) {
      if (G.ScooterData.stato === -1) {
        await MessageBox(
          'Senza lo scooter non puoi andare nelle discoteche fuori porta...',
          'Discoteca fuori porta',
          MB_OK | MB_ICONINFORMATION,
        );
        await Evento();
        return;
      }
    }

    if (DiscoMem[numdisco].mass === G.x_giornoset) {
      /* [24 Marzo 1998] versione 0.6.2a */
      await MessageBox(
        "Un cartello recita che oggi e' il giorno di chiusura settimanale...",
        'Giorno di chiusura',
        MB_OK | MB_ICONINFORMATION,
      );
      return;
    }

    if (G.sesso === 'M') Prezzo = DiscoMem[numdisco].prezzo;
    else Prezzo = DiscoMem[numdisco].prezzo - 10;

    if (Prezzo > G.Soldi) {
      /* check costo */
      await nomoney(DISCO);
    } else {
      if (DiscoMem[numdisco].cc > G.Fama && G.sesso === 'M') {
        /* check selezione all'ingresso */
        TabbozPlaySound(302);
        await MessageBox(
          "Mi dispiace signore, conciato cosi', qui non puo' entrare...\nVenga vestito meglio la prossima volta, signore.",
          "Selezione all' ingresso",
          MB_OK | MB_ICONINFORMATION,
        );
        if (G.Reputazione > 2) G.Reputazione -= 1;
        if (G.Fama > 2) G.Fama -= 1;
      } else {
        TabbozPlaySound(303 + random(3)); // suoni: 0303 -> 0305
        G.Soldi -= Prezzo;
        G.Fama += DiscoMem[numdisco].fama;
        G.Reputazione += DiscoMem[numdisco].xxx;
        if (G.Fama > 100) G.Fama = 100;
        if (G.Reputazione > 100) G.Reputazione = 100;
      }
    }
    await Evento();
  }
}

//******************************************************************
// Disco...
//******************************************************************

export async function Disco(): Promise<void> {
  await apriFinestra({
    title: 'Disco',
    icon: icona('ZDISCO'),
    build(win) {
      // WM_INITDIALOG
      numdisco = 0;
      const testo = h('p', { class: 'testo' }, `O tip${ao()}, in che disco andiamo ?`); // 120

      /* [24 Marzo 1998] -  Perche' Discoteca era fino ad */
      /* oggi l'unica finestra che non mostrava i soldi   */
      /* che il tabbozzo ha ???                           */
      const cSoldi = campo('Soldi:', MostraSoldi(G.Soldi)); // 110

      // 101..108
      const radio = NomiDisco.map((nome, k) => {
        const wParam = 101 + k;
        const id = `disco-${wParam}`;
        const input = h('input', { type: 'radio', name: 'disco', id });
        input.addEventListener('change', () => {
          if (!input.checked) return;
          numdisco = wParam - 100;
          const buf = LoadString(wParam);
          let tmp: string;
          if (G.sesso === 'M')
            // Le donne pagano meno...
            tmp = buf.replace('%s', () => MostraSoldi(DiscoMem[numdisco].prezzo));
          else tmp = buf.replace('%s', () => MostraSoldi(DiscoMem[numdisco].prezzo - 10));
          testo.textContent = tmp;
        });
        return h('div', { class: 'field-row' }, input, h('label', { htmlFor: id }, nome));
      });

      win.body.append(
        h('div', { class: 'incasso griglia2' }, radio),
        h('div', { class: 'incasso bianco' }, testo),
        h('div', { class: 'incasso row' }, img(icona('ZDISCO')), h('div', { class: 'grow' }, cSoldi.el)),
        h(
          'div',
          { class: 'row' },
          pulsante(
            'OK',
            async () => {
              // IDOK
              await PagaDisco();
              win.close();
            },
            'default grow',
          ),
          pulsante('Annulla', () => win.close(), 'grow'), // IDCANCEL
        ),
      );
    },
  });
}
