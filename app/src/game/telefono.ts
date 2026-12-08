/*
 * Tabboz Simulator, (C) 1997-2000 Andrea Bonomi, Emanuele Caccialanza,
 * Daniele Gazzarri — porting TypeScript, licenza GNU GPL v3 o successiva.
 * Versione 2026 (riscrittura TypeScript, interfaccia touch, web/iOS/Android, correzioni)
 * (C) 2026 Andrea Guglielmo — https://github.com/darkhim/tabboz
 *
 * File C di origine: telefono.c
 * Iniziato il 31 Marzo 1999
 */
import { G } from '../core/state';
import type { Cellulare, Abbonamento } from '../core/state';
import { MostraSoldi, bmp, icona, TabbozPlaySound } from '../core/util';
import {
  h,
  img,
  pulsante,
  pulsanteOk,
  campo,
  apriFinestra,
  MessageBox,
  MB_OK,
  MB_YESNO,
  MB_ICONQUESTION,
  MB_ICONINFORMATION,
  IDYES,
} from '../core/ui';
import { CELLULRABBONAM } from '../core/costanti';
import { nomoney } from './principale';

export const CellularMem: Cellulare[] = [
  { dual: 0, fama: 2, stato: 100, prezzo: 290, nome: 'Motorolo d170' },
  { dual: 0, fama: 7, stato: 100, prezzo: 590, nome: 'Motorolo 8700' },
  { dual: 1, fama: 10, stato: 100, prezzo: 990, nome: 'Macro TAC 8900' },
];

function abb(
  abbonamento: number,
  dualonly: number,
  creditorest: number,
  fama: number,
  prezzo: number,
  nome: string,
): Abbonamento {
  return { abbonamento, dualonly, creditorest, fama, prezzo, nome };
}

export const AbbonamentMem: Abbonamento[] = [
  abb(1, 0, 50, 1, 100, 'Onmitel'), // Abbonamenti
  abb(1, 0, 50, 1, 100, 'DIM'),
  abb(1, 1, 100, 1, 100, 'Vind'),
  abb(0, 0, 50, 1, 60, 'Onmitel'), // Ricariche
  abb(0, 0, 100, 1, 110, 'Onmitel'),
  abb(0, 0, 50, 1, 60, 'DIM'), // Ricariche
  abb(0, 0, 100, 1, 110, 'DIM'),
  abb(0, 1, 50, 1, 50, 'Vind'), // Ricariche
  abb(0, 1, 100, 1, 100, 'Vind'),
];

/** `static int scelta = 0` di CompraCellulare: sopravvive tra un'apertura e l'altra. */
let sceltaCellulare = 0;
/** `static int scelta = 0` di AbbonaCellulare: sopravvive tra un'apertura e l'altra. */
let sceltaAbbonamento = 0;

let radioSeq = 0;

function radio(gruppo: string, testo: string, onSel: () => void): HTMLElement {
  const id = `telefono-radio-${++radioSeq}`;
  const input = h('input', { type: 'radio', id, name: gruppo });
  input.addEventListener('change', () => {
    if (input.checked) onSel();
  });
  return h('div', { class: 'field-row' }, input, h('label', { htmlFor: id }, testo));
}

function rigaSoldi(): HTMLElement {
  const soldi = campo('Soldi:', MostraSoldi(G.Soldi));
  soldi.el.classList.add('grow');
  return h('div', { class: 'row incasso' }, img(icona('ZTELEFONO')), soldi.el);
}

// ------------------------------------------------------------------------------------------
//  Controlla se e' un giorno di vacanza...
// ------------------------------------------------------------------------------------------

async function CellularVacanza(): Promise<number> {
  if (G.x_vacanza !== 2) return 0;
  else {
    await MessageBox(
      "Stranamente, in un giorno di vacanza, il negozio e' chiuso...",
      'Telefonino',
      MB_OK | MB_ICONINFORMATION,
    );
    return -1;
  }
}

// ------------------------------------------------------------------------------------------
//  Compra Cellulare
// ------------------------------------------------------------------------------------------

async function CompraCellulare(): Promise<void> /* 31 Marzo 1999 */ {
  // [indice in CellularMem, bitmap, descrizione] nell'ordine di lettura del dialogo originale
  const modelli: [number, number, string][] = [
    [
      0,
      1452,
      "Liberta', versatilita' e sicurezza di comunicazione a prezzo giusto, queste le caratteristiche del telefono cellulare GSM Motorolo d170.",
    ],
    [
      2,
      1450,
      "DUAL BAND 900/ 1800\nMotorolo Macro Tac 8900 e' il primo telefono cellulare in commercio in grado di passare automaticamente dalla banda di frequenza GSM 900 alla banda GSM 1800.",
    ],
    [
      1,
      1451,
      "Lo stile e' classico e inconfondibile ma le prestazioni sono interamente rinnovate e di altissimo livello. Mototolo 8700 consente un'autonomia di conversazione sorprendente (ben 9 mesi!) e un tempo di standby fino a 135 anni",
    ],
  ];

  await apriFinestra({
    title: 'Compra Telefonino',
    build(win) {
      const gruppo = `compracellulare-${++radioSeq}`;

      win.body.append(
        h(
          'div',
          { class: 'col' },
          ...modelli.map(([i, bitmap, descrizione]) =>
            h(
              'div',
              { class: 'col incasso' },
              radio(gruppo, CellularMem[i].nome, () => {
                /* 110, 111, 112 */
                sceltaCellulare = i;
              }),
              h(
                'div',
                { class: 'row' },
                h('div', { style: 'flex: 0 0 56px; text-align: center' }, img(bmp(bitmap))),
                h('p', { class: 'testo centro grow' }, descrizione),
              ),
              // controlli 120 + i
              h('div', { class: 'row centro' }, h('span', { class: 'campo-valore' }, MostraSoldi(CellularMem[i].prezzo))),
            ),
          ),
          rigaSoldi(),
          h(
            'div',
            { class: 'row' },
            h('span', { class: 'grow' }),
            pulsante(
              'OK',
              async () => {
                if (G.Soldi < CellularMem[sceltaCellulare].prezzo) {
                  // Controlla se ha abbastanza soldi...
                  await nomoney(CELLULRABBONAM);
                  win.close();
                  return;
                }

                G.Soldi -= CellularMem[sceltaCellulare].prezzo;
                G.CellularData = { ...CellularMem[sceltaCellulare] };
                G.Fama += CellularMem[sceltaCellulare].fama;
                if (G.Fama > 100) G.Fama = 100;

                win.close();
              },
              'default',
            ),
            pulsante('Annulla', () => win.close()),
          ),
        ),
      );
    },
  });
}

// ------------------------------------------------------------------------------------------
//  Abbonamento
// ------------------------------------------------------------------------------------------

async function AbbonaCellulare(): Promise<void> /* 31 Marzo 1999 */ {
  // [bitmap, nome esteso, indice attivazione, indici ricariche]
  const gestori: [number, string, number, number[]][] = [
    [1470, 'Onmitel Pronto Italia', 0, [3, 4]],
    [1471, 'Delecom Italia Mobile', 1, [5, 6]],
    [1472, '', 2, [7, 8]],
  ];

  await apriFinestra({
    title: 'Ricarica Telefonino',
    build(win) {
      const gruppo = `abbonacellulare-${++radioSeq}`;

      // Controlli 110..118: il testo del radio e' il prezzo (SetDlgItemText su 110 + i)
      const voce = (i: number): HTMLElement =>
        radio(gruppo, MostraSoldi(AbbonamentMem[i].prezzo), () => {
          sceltaAbbonamento = i;
        });

      const f105 = campo('Abbonamento:');
      f105.el.classList.add('grow');

      win.body.append(
        h(
          'div',
          { class: 'col' },
          ...gestori.map(([bitmap, esteso, attivazione, ricariche]) =>
            h(
              'div',
              { class: 'col incasso' },
              h('div', { class: 'row centro' }, img(bmp(bitmap))),
              h(
                'div',
                { class: 'griglia2' },
                h('div', { class: 'col' }, h('div', { class: 'grassetto' }, 'Attivazione'), voce(attivazione)),
                h('div', { class: 'col' }, h('div', { class: 'grassetto' }, 'Ricariche'), ...ricariche.map(voce)),
              ),
              esteso ? h('div', { class: 'centro' }, esteso) : null,
            ),
          ),
          f105.el,
          rigaSoldi(),
          h(
            'div',
            { class: 'row' },
            h('span', { class: 'grow' }),
            pulsante(
              'OK',
              async () => {
                const scelta = sceltaAbbonamento;
                if (G.Soldi < AbbonamentMem[scelta].prezzo) {
                  // Controlla se ha abbastanza soldi...
                  await nomoney(CELLULRABBONAM);
                  win.close();
                  return;
                }

                if (AbbonamentMem[scelta].abbonamento === 1) {
                  // Abbonamento, no problem...
                  G.Soldi -= AbbonamentMem[scelta].prezzo;
                  G.AbbonamentData = { ...AbbonamentMem[scelta] };
                  if (G.CellularData.stato > -1) TabbozPlaySound(602);

                  win.close();
                } else {
                  // Ricarica...
                  if (G.AbbonamentData.creditorest > -1 && G.AbbonamentData.nome === AbbonamentMem[scelta].nome) {
                    G.Soldi -= AbbonamentMem[scelta].prezzo;
                    G.AbbonamentData.creditorest += AbbonamentMem[scelta].creditorest;
                    if (G.CellularData.stato > -1) TabbozPlaySound(602);
                    win.close();
                  } else
                    await MessageBox(
                      'Oh, che  te ne fai di una ricarica se non hai la sim ???',
                      'Telefonino',
                      MB_OK | MB_ICONINFORMATION,
                    );
                }
              },
              'default',
            ),
            pulsante('Annulla', () => win.close()),
          ),
        ),
      );

      // WM_INITDIALOG
      if (G.AbbonamentData.creditorest > -1) {
        f105.set(G.AbbonamentData.nome);
      }
    },
  });
}

// ------------------------------------------------------------------------------------------
//  Cellulare
// ------------------------------------------------------------------------------------------

export async function Cellular(): Promise<void> /* 31 Marzo 1999 */ {
  await apriFinestra({
    title: 'Telefonino',
    build(win) {
      const f104 = campo('Soldi:');
      f104.el.classList.add('grow');
      const f120 = campo('Telefono:');
      const f121 = campo('Abbonamento:');
      const f122 = campo('Credito restante:');

      const AggiornaCell = (): void => {
        f104.set(MostraSoldi(G.Soldi));

        if (G.CellularData.stato > -1) {
          f120.set(G.CellularData.nome);
        } else {
          f120.set('');
        }

        if (G.AbbonamentData.creditorest > -1) {
          f121.set(G.AbbonamentData.nome); // Abbonamento
          f122.set(MostraSoldi(G.AbbonamentData.creditorest)); // Credito
        } else {
          f121.set('');
          f122.set('');
        }
      };

      win.body.append(
        h(
          'div',
          { class: 'col' },
          h(
            'div',
            { class: 'azioni' },
            pulsante('Compra telefonino', async () => {
              /* 110 */
              if ((await CellularVacanza()) === 0) {
                await CompraCellulare();
                AggiornaCell();
              }
            }),
            pulsante('Vendi telefonino', async () => {
              /* 111 */
              if ((await CellularVacanza()) === 0) {
                if (G.CellularData.stato > -1) {
                  const offerta = Math.trunc(G.CellularData.prezzo / 2) + 15;
                  const scelta = await MessageBox(
                    `Ti posso dare ${MostraSoldi(offerta)} per il tuo telefonino... vuoi vendermelo ?`,
                    'Telefonino',
                    MB_YESNO | MB_ICONQUESTION,
                  );
                  if (scelta === IDYES) {
                    G.CellularData.stato = -1;
                    G.Soldi += offerta;
                  } else
                    await MessageBox(
                      'Allora vai a farti fottere, pirletta !',
                      'Telefonino',
                      MB_OK | MB_ICONINFORMATION,
                    );
                } else {
                  await MessageBox('Che telefonino vuoi vendere, pirletta ?', 'Telefonino', MB_OK | MB_ICONINFORMATION);
                }
                AggiornaCell();
              }
            }),
            pulsante('Ricarica', async () => {
              /* 112 */
              if ((await CellularVacanza()) === 0) {
                await AbbonaCellulare();
                AggiornaCell();
              }
            }),
          ),
          h('div', { class: 'col incasso' }, f120.el, f121.el, f122.el),
          h(
            'div',
            { class: 'row' },
            h('div', { class: 'row incasso grow' }, img(icona('ZTELEFONO')), f104.el),
            pulsanteOk(win),
          ),
        ),
      );

      // WM_INITDIALOG
      AggiornaCell();
    },
  });
}
