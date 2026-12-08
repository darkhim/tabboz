/*
 * Tabboz Simulator, (C) 1997-2000 Andrea Bonomi, Emanuele Caccialanza,
 * Daniele Gazzarri — porting TypeScript, licenza GNU GPL v3 o successiva.
 * Versione 2026 (riscrittura TypeScript, interfaccia touch, web/iOS/Android, correzioni)
 * (C) 2026 Andrea Guglielmo — https://github.com/darkhim/tabboz
 *
 * File C di origine: scooter.c
 */
import { G, flags, ao } from '../core/state';
import type { Scooter as StScooter } from '../core/state';
import { random, MostraSoldi, bmp, icona, TabbozPlaySound } from '../core/util';
import {
  h,
  img,
  pulsante,
  pulsanteOk,
  campo,
  apriFinestra,
  MessageBox,
  MB_OK,
  MB_ICONSTOP,
  MB_ICONQUESTION,
  MB_ICONINFORMATION,
} from '../core/ui';
import { SCOOTER } from '../core/costanti';
import { Evento } from './eventi';
import { nomoney } from './principale';

/* Il 28 Aprile 1998 la procedura scooter e' cambiata radicalmente... */

const n_carburatore = ['12/10', '16/16', '19/19', '20/20', '24/24', 'custom'];
const n_cc = ['50cc', '70cc', '90cc', '120cc', '150cc', '3969cc'];
const n_marmitta = ['standard', 'silenziosa', 'rumorosa', 'rumorosissima'];
const n_filtro = ['standard', 'P1', 'P2', 'P2+', 'Extreme'];

export const n_attivita = [
  'mancante',
  'funzionante',
  'ingrippato',
  'invasato',
  'parcheggiato',
  'sequestrato',
  'a secco',
];

// prettier-ignore
const tabella = [
     65,    70,  -100,  -100,  -100, -100,
     70,    80,    95,  -100,  -100, -100,
  -1000,    90,   100,   115,  -100, -100,
  -1000, -1000,   110,   125,   135, -100,
  -1000, -1000, -1000,   130,   150, -100,
  -1000, -1000, -1000, -1000, -1000,  250,
];

function sc(
  speed: number,
  marmitta: number,
  carburatore: number,
  cc: number,
  filtro: number,
  prezzo: number,
  attivita: number,
  stato: number,
  nome: string,
  fama: number,
): StScooter {
  return { speed, marmitta, carburatore, cc, filtro, prezzo, attivita, stato, nome, fama };
}

export const ScooterMem: StScooter[] = [
  sc(0, 0, 0, 0, 0, 0, 0, -1, 'Nessuno scooter', 0),
  sc(65, 0, 0, 0, 0, 2498, 1, 100, 'Magutty Firecow', 5),
  sc(75, 0, 1, 1, 1, 4348, 1, 100, 'Honda F98', 10),
  sc(105, 1, 1, 2, 1, 6498, 1, 100, 'Mizzubisci R200 Millenium', 15),

  sc(75, 0, 0, 1, 1, 4298, 1, 100, 'Magutty Firecow+', 7),
  sc(100, 0, 1, 2, 1, 5998, 1, 100, 'Magutty Firecow II', 10),
  sc(100, 0, 1, 2, 1, 6348, 1, 100, 'Honda F98s', 13),

  sc(250, 0, 5, 5, 0, 1450, 1, 100, 'Lexux LS400 ', 60),
];

// prettier-ignore
export const PezziMem = [
  400, 500, 600,       /* marmitte    */
  300, 470, 650, 800,  /* carburatori */
  200, 400, 800, 1000, /* cc          */
  50, 120, 270, 400,   /* filtro      */
];

/** Variabile globale `scelta` del C (qui usata solo da Concessionario/AcquistaScooter). */
let scelta = -1;

// ---------------------------------------------------------------------------
// Supporto interfaccia: i "controlli" di un dialogo, indicizzati con l'ID
// numerico della risorsa originale (SetDlgItemText(hDlg, ID, testo)).
// ---------------------------------------------------------------------------

interface Controllo {
  set(testo: string | number): void;
}
type Controlli = Record<number, Controllo | undefined>;

/** Testo senza etichetta (es. nome dello scooter). */
function etichetta(cls: string): { el: HTMLElement; set(t: string | number): void } {
  const el = h('div', { class: cls });
  return { el, set: (t) => (el.textContent = String(t)) };
}

/** Riga "icona + Soldi:" presente in quasi tutti i dialoghi. */
function rigaSoldi(c: Controlli, nomeIcona: string): HTMLElement {
  const soldi = campo('Soldi:', MostraSoldi(G.Soldi));
  soldi.el.classList.add('grow');
  c[104] = soldi;
  return h('div', { class: 'row incasso' }, img(icona(nomeIcona)), soldi.el);
}

let radioSeq = 0;

function radio(gruppo: string, testo: string, onSel: () => void): HTMLElement {
  const id = `scooter-radio-${++radioSeq}`;
  const input = h('input', { type: 'radio', id, name: gruppo });
  input.addEventListener('change', () => {
    if (input.checked) onSel();
  });
  return h('div', { class: 'field-row' }, input, h('label', { htmlFor: id }, testo));
}

// ******************************************************************
// Calcola la velocita' massima dello scooter, sencodo il tipo di marmitta,
// carburatore, etc...

export async function CalcolaVelocita(): Promise<void> {
  /* 28 Novembre 1998 0.81pr Bug ! Se lo scooter era ingrippato, cambiando il filtro
     dell' aria o la marmitta la velocita' diventava un numero negativo... */
  const S = G.ScooterData;

  S.speed = S.marmitta * 5 + S.filtro * 5 + tabella[S.cc + S.carburatore * 6];

  S.attivita = 1; /* Sano...    */

  /* 26 Novembre 1998 0.81pr  Arggg!!! Un bug !!! */
  /* Se lo scooter sta' per essere comprato, non fa' questi noiosi check... */

  if (!flags.showscooter) {
    if (S.speed <= -500) S.attivita = 3; /* Invasato   */
    else if (S.speed <= -1) S.attivita = 2; /* Ingrippato */

    if (G.benzina < 1) S.attivita = 6; /* A secco    */

    if (S.attivita !== 1) {
      await MessageBox(`Il tuo scooter e' ${n_attivita[S.attivita]}.`, 'Attenzione', MB_OK | MB_ICONINFORMATION);
      return;
    }
  }
}

// -----------------------------------------------------------------------

export function MostraSpeed(): string {
  switch (G.ScooterData.attivita) {
    case 1:
      return `${G.ScooterData.speed}Km/h`;
    case 2:
    case 3:
    case 4:
    case 5:
    case 6:
      return `(${n_attivita[G.ScooterData.attivita]})`;
    default:
      return '';
  }
}

/**
 * AggiornaScooter(hDlg): come nell'originale scrive sempre tutti gli ID;
 * quelli che il dialogo corrente non possiede vengono ignorati.
 */
function AggiornaScooter(c: Controlli): void {
  const S = G.ScooterData;
  c[104]?.set(MostraSoldi(G.Soldi));

  if (S.stato !== -1) {
    c[116]?.set(S.nome);
    const quot = Math.trunc(G.benzina / 10);
    const rem = G.benzina % 10;
    c[107]?.set(`${quot}.${rem}l`);

    c[110]?.set(MostraSpeed());
    c[111]?.set(n_marmitta[S.marmitta]);
    c[112]?.set(n_carburatore[S.carburatore]);
    c[113]?.set(n_cc[S.cc]);
    c[114]?.set(n_filtro[S.filtro]);
    c[115]?.set(`${S.stato}%`);

    c[117]?.set(MostraSoldi(S.prezzo));
  } else {
    for (const id of [107, 110, 111, 112, 113, 114, 115, 116, 117]) c[id]?.set('');
  }
}

/** Crea i campi "statistiche" richiesti (ID originali) e li registra in `c`. */
function statistiche(c: Controlli, ids: number[]): HTMLElement[] {
  const nomi: Record<number, string> = {
    110: "Velocita':",
    111: 'Marmitta:',
    112: 'Carburatore:',
    113: 'Cilindrata:',
    114: "Filtro dell' aria:",
    115: 'Efficienza:',
    107: 'Benzina:',
    117: 'Costo:',
  };
  return ids.map((id) => {
    const f = campo(nomi[id]);
    c[id] = f;
    return f.el;
  });
}

/********************************************************************/
/* Scooter...                                                       */
/********************************************************************/

export async function Scooter(): Promise<void> {
  await apriFinestra({
    title: 'Scooter',
    build(win) {
      const c: Controlli = {};
      let b105: HTMLButtonElement;
      const set105 = (t: string): void => {
        b105.textContent = t;
      };

      const nome = etichetta('incasso centro grassetto');
      nome.el.style.minHeight = '14px';
      c[116] = nome;

      const azioni = h(
        'div',
        { class: 'azioni' },
        pulsante('Concessionario', async () => {
          /* 101 */
          if (G.x_vacanza === 2) {
            await MessageBox(
              `Oh, tip${ao()}... oggi il concessionario e' chiuso...`,
              'Concessionario',
              MB_OK | MB_ICONINFORMATION,
            );
            return;
          }

          await Concessionario();
          await Evento();
          AggiornaScooter(c);
        }),
        pulsante('Trucca scooter', async () => {
          /* 102 - Trucca */
          if (G.ScooterData.stato !== -1) {
            if (G.x_vacanza !== 2) {
              /* 28 Aprile 1998 La procedura per truccare gli scooter cambia completamente... */
              await TruccaScooter();
              await Evento();
              AggiornaScooter(c);
              return;
            } else {
              await MessageBox(
                `Oh, tip${ao()}... oggi il meccanico e' chiuso...`,
                'Trucca lo scooter',
                MB_OK | MB_ICONINFORMATION,
              );
            }
          } else
            await MessageBox(
              'Scusa, ma quale scooter avresti intenzione di truccare visto che non ne hai neanche uno ???',
              'Trucca lo scooter',
              MB_OK | MB_ICONQUESTION,
            );

          set105('Parcheggia scooter'); /* 7 Maggio 1998 */

          if (G.ScooterData.attivita === 4) set105('Usa scooter');

          await Evento();
        }),
        pulsante('Ripara scooter', async () => {
          /* 103 - Ripara */
          if (G.ScooterData.stato !== -1) {
            if (G.ScooterData.stato === 100)
              await MessageBox(
                "Che motivi hai per voleer riparare il tuo scooter\nvisto che e' al 100% di efficienza ???",
                'Ripara lo scooter',
                MB_OK | MB_ICONQUESTION,
              );
            else {
              if (G.x_vacanza !== 2) {
                await RiparaScooter();
                AggiornaScooter(c);
              } else {
                await MessageBox(
                  `Oh, tip${ao()}... oggi il meccanico e' chiuso...`,
                  'Ripara lo scooter',
                  MB_OK | MB_ICONINFORMATION,
                );
              }
            }
            return;
          } else
            await MessageBox(
              'Mi spieghi come fai a farti riparare lo scooter se non lo hai ???',
              'Ripara lo scooter',
              MB_OK | MB_ICONQUESTION,
            );
          await Evento();
        }),
      );

      b105 = pulsante('Parcheggia/Usa Scooter', async () => {
        /* 105 - Parcheggia / Usa Scooter	7 Maggio 1998 */
        if (G.ScooterData.stato < 0) {
          await MessageBox(
            'Mi spieghi come fai a parcheggiare lo scooter se non lo hai ???',
            'Parcheggia lo scooter',
            MB_OK | MB_ICONQUESTION,
          );
          return;
        }

        switch (G.ScooterData.attivita) {
          case 1:
            G.ScooterData.attivita = 4;
            set105('Usa scooter');
            break;
          case 4:
            G.ScooterData.attivita = 1;
            set105('Parcheggia scooter');
            break;
          default:
            await MessageBox(
              `Mi spieghi come fai a parcheggiare lo scooter visto che e' ${n_attivita[G.ScooterData.attivita]} ???`,
              'Parcheggia lo scooter',
              MB_OK | MB_ICONQUESTION,
            );
        }

        AggiornaScooter(c);
      });

      const b106 = pulsante('Fai benza', async () => {
        /* 106 - Fai Benzina	8 Maggio 1998 */
        if (G.ScooterData.stato < 0) {
          await MessageBox(
            'Mi spieghi come fai a far benzina allo scooter se non lo hai ???',
            'Fai benza',
            MB_OK | MB_ICONQUESTION,
          );
          return;
        }

        switch (G.ScooterData.attivita) {
          case 1:
          case 2:
          case 3:
          case 6:
            if (G.Soldi < 10) {
              await MessageBox(
                `Al distributore automatico puoi fare un minimo di ${MostraSoldi(10)} di benzina...`,
                'Fai benza',
                MB_OK | MB_ICONQUESTION,
              );
              break;
            }

            G.Soldi -= 10;

            G.benzina = 50; /* 5 litri, il massimo che puo' contenere... */

            if (G.ScooterData.cc === 5) G.benzina = 850; /* 85 litri, x la macchinina un po' figa... */
            flags.showscooter = 0;
            await CalcolaVelocita();

            await MessageBox(
              `Fai ${MostraSoldi(10)} di benzina e riempi lo scooter...`,
              'Fai benza',
              MB_OK | MB_ICONINFORMATION,
            );
            break;

          default:
            await MessageBox(
              `Mi spieghi come fai a far benzina allo scooter visto che e' ${n_attivita[G.ScooterData.attivita]} ???`,
              'Fai benza',
              MB_OK | MB_ICONQUESTION,
            );
        }

        AggiornaScooter(c);
        await Evento();
      });

      win.body.append(
        h(
          'div',
          { class: 'col' },
          azioni,
          h(
            'fieldset',
            { class: 'col' },
            h('legend', null, 'Statistiche scooter'),
            nome.el,
            ...statistiche(c, [110, 113, 115, 107]),
            b105,
            b106,
          ),
          h('div', { class: 'row' }, h('div', { class: 'grow' }, rigaSoldi(c, 'Z1')), pulsanteOk(win)),
        ),
      );

      // WM_INITDIALOG
      c[104]?.set(MostraSoldi(G.Soldi));

      set105('Parcheggia scooter'); /* 7 Maggio 1998 */

      if (G.ScooterData.stato !== -1) {
        AggiornaScooter(c);
        if (G.ScooterData.attivita === 4) {
          set105('Usa scooter');
        }
      }
    },
  });
}

/********************************************************************/
/* Acquista Scooter                                                 */
/********************************************************************/

/** `risorsa`: 78 = scooter Malagutty, 79 = scooter di altre marche. */
async function AcquistaScooter(risorsa: number): Promise<void> {
  let ScooterTemp: StScooter;

  // [bitmap, ID del radio (121..126)] nell'ordine di lettura del dialogo originale
  const modelli: [number, number][] =
    risorsa === 78
      ? [
          [1260, 121],
          [1263, 124],
          [1264, 125],
        ]
      : [
          [1261, 122],
          [1262, 123],
          [1265, 126],
        ];

  await apriFinestra({
    title: 'Acquista scooter',
    build(win) {
      const c: Controlli = {};
      const gruppo = `acquistascooter-${++radioSeq}`;

      const seleziona = (wParam: number): void => {
        const num_moto = wParam - 120;
        scelta = num_moto;
        G.ScooterData = { ...ScooterMem[num_moto] };
        flags.showscooter = 1;
        // con showscooter = 1 CalcolaVelocita non mostra mai messaggi: e' di fatto sincrona
        void CalcolaVelocita();
        flags.showscooter = 0;

        AggiornaScooter(c);
        // Il C lasciava qui ScooterMem[0] fino alla chiusura del dialogo. Su mobile
        // l'app puo' essere salvata e chiusa in qualsiasi momento: si rimette subito
        // lo scooter posseduto, cosi' l'anteprima non finisce mai nel salvataggio.
        G.ScooterData = ScooterTemp;
      };

      const annulla = (): void => {
        scelta = -1;
        G.ScooterData = ScooterTemp;
        win.close();
      };
      annullaCorrente = annulla;

      win.body.append(
        h(
          'div',
          { class: 'col' },
          ...modelli.map(([bitmap, id]) =>
            h(
              'div',
              { class: 'col incasso' },
              img(bmp(bitmap)),
              radio(gruppo, ScooterMem[id - 120].nome.trim(), () => seleziona(id)),
            ),
          ),
          ...statistiche(c, [110, 111, 112, 113, 114, 117]),
          rigaSoldi(c, 'SCOOTER'),
          h(
            'div',
            { class: 'row' },
            h('span', { class: 'grow' }),
            pulsante(
              'OK',
              () => {
                G.ScooterData = ScooterTemp;
                win.close();
              },
              'default',
            ),
            pulsante('Annulla', annulla),
          ),
        ),
      );

      // WM_INITDIALOG
      scelta = -1;
      ScooterTemp = G.ScooterData;
      c[104]?.set(MostraSoldi(G.Soldi));
    },
    onCloseRequest() {
      annullaCorrente();
    },
  });
}

/** Gestore IDCANCEL del dialogo AcquistaScooter aperto (usato dalla X del titolo). */
let annullaCorrente: () => void = () => {};

/********************************************************************/
/* Vendi Scooter                                                    */
/********************************************************************/

async function VendiScooter(): Promise<void> {
  let offerta = 0;

  await apriFinestra({
    title: 'Vendi Scooter',
    build(win) {
      const c: Controlli = {};
      const nome = etichetta('incasso centro grassetto');
      c[116] = nome;
      const f118 = campo('Offerta:');
      f118.el.classList.add('grow');
      c[118] = f118;

      win.body.append(
        h(
          'div',
          { class: 'col' },
          img(bmp(1252)),
          nome.el,
          ...statistiche(c, [110, 111, 112, 113, 114, 115]),
          h('div', { class: 'row incasso' }, img(icona('Z1')), f118.el),
          h(
            'div',
            { class: 'row' },
            h('span', { class: 'grow' }),
            pulsante(
              'OK',
              () => {
                G.ScooterData = { ...ScooterMem[0] }; /* nessuno scooter			*/
                G.benzina = 0; /* serbatoio vuoto	7 Maggio 1998	*/
                G.ScooterData.stato = -1;

                G.Soldi = G.Soldi + offerta;

                win.close();
              },
              'default',
            ),
            pulsante('Annulla', () => win.close()),
          ),
        ),
      );

      // WM_INITDIALOG
      const quot = Math.trunc(G.ScooterData.prezzo / 100);
      if (G.ScooterData.attivita === 1 || G.ScooterData.attivita === 4)
        /* 0.8.1pr 28 Novembre 1998 - Se lo scooter e' sputtanato, vale meno... */
        offerta = quot * (G.ScooterData.stato - 10 - random(10));
      else offerta = quot * (G.ScooterData.stato - 50 - random(10));

      if (offerta < 50) offerta = 50; /* se vale meno di 50.000 nessuno lo vuole... */
      /* 0.8.1pr 28 Novembre 1998 - se vale meno di 50.000, viene pagato 50.000      */

      AggiornaScooter(c);

      c[118]?.set(MostraSoldi(offerta));
    },
  });
}

/********************************************************************/
/* Ripara Scooter                                                   */
/********************************************************************/

async function RiparaScooter(): Promise<void> {
  let costo = 0;

  await apriFinestra({
    title: 'Ripara Scooter',
    build(win) {
      const c: Controlli = {};
      const f105 = etichetta('centro grassetto');
      c[105] = f105;

      win.body.append(
        h(
          'div',
          { class: 'col' },
          img(bmp(1253)),
          h(
            'p',
            { class: 'testo centro' },
            'Vendesi Panda, anno 1989, 140.000 Km, colore rosso, perfetto stato di conservazione.',
          ),
          h('hr'),
          h('p', { class: 'testo centro' }, "Il costo della riparazione dello scooter e' di"),
          f105.el,
          rigaSoldi(c, 'ZLAVORO2'),
          h(
            'div',
            { class: 'row' },
            h('span', { class: 'grow' }),
            pulsante(
              'OK',
              async () => {
                if (costo > G.Soldi) await nomoney(SCOOTER);
                else {
                  // Per questa cagata, crascia il tabboz all' uscita...
                  //					if (sound_active) TabbozPlaySound(102);

                  G.ScooterData.stato = 100;
                  G.Soldi -= costo;
                  await CalcolaVelocita();
                }
                win.close();
              },
              'default',
            ),
            pulsante('Annulla', () => win.close()),
          ),
        ),
      );

      // WM_INITDIALOG
      // Calcola il costo della riparazione dello scooter...
      costo = Math.trunc(G.ScooterData.prezzo / 100) * (100 - G.ScooterData.stato) + 10;

      c[104]?.set(MostraSoldi(G.Soldi));
      c[105]?.set(MostraSoldi(costo));
    },
  });
}

/********************************************************************/
/* Trucca Scooter                                                   */
/* 28 Aprile 1998 La procedura per truccare gli scooter cambia completamente... */
/********************************************************************/

async function TruccaScooter(): Promise<void> {
  await apriFinestra({
    title: 'Trucca Scooter',
    build(win) {
      const c: Controlli = {};
      const nome = etichetta('incasso centro grassetto');
      c[116] = nome;

      const pezzo = (testo: string, wParam: number): HTMLButtonElement =>
        pulsante(testo, async () => {
          await CompraUnPezzo(wParam - 121 + 74);
          /* CalcolaVelocita(hDlg); */
          AggiornaScooter(c);
        });

      win.body.append(
        h(
          'div',
          { class: 'col' },
          h(
            'div',
            { class: 'azioni' },
            pezzo('Carburatore', 121),
            pezzo('Marmitta', 122),
            pezzo('Pistone/Cilindro', 123),
            pezzo("Filtro dell' aria", 124),
          ),
          h(
            'fieldset',
            { class: 'col' },
            h('legend', null, 'Statistiche scooter'),
            nome.el,
            ...statistiche(c, [110, 111, 112, 113, 114, 115]),
          ),
          h('div', { class: 'row' }, h('div', { class: 'grow' }, rigaSoldi(c, 'ZLAVORO2')), pulsanteOk(win)),
        ),
      );

      // WM_INITDIALOG
      TabbozPlaySound(101);
      AggiornaScooter(c);
    },
  });
}

// -----------------------------------------------------------------------
// Routine di acquisto generika di un pezzo di motorino
// -----------------------------------------------------------------------

interface DialogoPezzi {
  /** etichetta e ID del campo con il pezzo attualmente montato */
  attuale: [string, number];
  /** [testo del pulsante, ID del pulsante (130..144)] */
  pulsanti: [string, number][];
  bitmap?: number;
}

const dialoghiPezzi: Record<number, DialogoPezzi> = {
  74: {
    attuale: ['Carburatore:', 105],
    pulsanti: [
      ['16/16', 133],
      ['19/19', 134],
      ['20/20', 135],
      ['24/24', 136],
    ],
  },
  75: {
    attuale: ['Marmitta:', 106],
    pulsanti: [
      ['Silenziosa', 130],
      ['Rumorosa', 131],
      ['Rumorosissima', 132],
    ],
    bitmap: 1270,
  },
  76: {
    attuale: ['Pistone/Cilindro;', 107],
    pulsanti: [
      ['70cc', 137],
      ['90cc', 138],
      ['120cc', 139],
      ['150cc', 140],
    ],
    bitmap: 1272,
  },
  77: {
    attuale: ["Filtro dell' aria:", 108],
    pulsanti: [
      ['P1', 141],
      ['P2', 142],
      ['P2+', 143],
      ['Extreme', 144],
    ],
    bitmap: 1271,
  },
};

/** `risorsa`: 74 carburatore, 75 marmitta, 76 pistone/cilindro, 77 filtro dell'aria. */
async function CompraUnPezzo(risorsa: number): Promise<void> {
  const d = dialoghiPezzi[risorsa];

  await apriFinestra({
    title: 'Trucca scooter',
    build(win) {
      const c: Controlli = {};
      const nome = etichetta('incasso centro grassetto');
      c[109] = nome;
      const attuale = campo(d.attuale[0]);
      c[d.attuale[1]] = attuale;

      const compra = async (wParam: number): Promise<void> => {
        if (G.Soldi < PezziMem[wParam - 130]) {
          await nomoney(SCOOTER);
          return;
        }
        G.Soldi -= PezziMem[wParam - 130];

        if (wParam <= 132) {
          /* marmitte ----------------------------------------------------------- */
          G.ScooterData.marmitta = wParam - 129; /* (1 - 3 ) */
        } else if (wParam <= 136) {
          /* carburatore -------------------------------------------------------- */
          G.ScooterData.carburatore = wParam - 132; /* ( 1 - 4 ) */
        } else if (wParam <= 140) {
          /* cc ----------------------------------------------------------------- */
          /* Piccolo bug della versione 0.6.91, qui c'era scritto ScooterData.marmitta */
          /* al posto di ScooterData.cc :-) */
          G.ScooterData.cc = wParam - 136; /* ( 1 - 4 ) */
        } else {
          /* filtro dell' aria -------------------------------------------------- */
          G.ScooterData.filtro = wParam - 140; /* (1 - 4) */
        }
        flags.showscooter = 0;
        await CalcolaVelocita();
        win.close();
      };

      const righe = d.pulsanti.map(([testo, wParam]) => {
        // il prezzo sta nel controllo (ID pulsante - 20): 110..124
        const prezzo = h('span', { class: 'campo-valore' });
        c[wParam - 20] = { set: (t) => (prezzo.textContent = String(t)) };
        const b = pulsante(testo, () => compra(wParam), 'grow');
        return h('div', { class: 'row' }, b, prezzo);
      });

      win.body.append(
        h(
          'div',
          { class: 'col' },
          nome.el,
          attuale.el,
          d.bitmap ? h('div', { class: 'row centro' }, img(bmp(d.bitmap))) : null,
          ...righe,
          h(
            'div',
            { class: 'row' },
            h('div', { class: 'grow' }, rigaSoldi(c, 'ZLAVORO2')),
            pulsante('Annulla', () => win.close()),
          ),
        ),
      );

      // WM_INITDIALOG
      c[109]?.set(G.ScooterData.nome);
      c[105]?.set(n_carburatore[G.ScooterData.carburatore]);
      c[106]?.set(n_marmitta[G.ScooterData.marmitta]);
      c[107]?.set(n_cc[G.ScooterData.cc]);
      c[108]?.set(n_filtro[G.ScooterData.filtro]);

      c[104]?.set(MostraSoldi(G.Soldi));

      for (let i = 110; i < 125; i++) {
        c[i]?.set(MostraSoldi(PezziMem[i - 110]));
      }
    },
  });
}

// -----------------------------------------------------------------------
// Concessionario...  7 Maggio 1998
// -----------------------------------------------------------------------

async function Concessionario(): Promise<void> {
  await apriFinestra({
    title: 'Concessionario Malagutty',
    build(win) {
      const c: Controlli = {};

      const compra = async (wParam: number): Promise<void> => {
        /* 101: Compra Scooter Malagutty	  */
        /* 102: Compra Scooter di altre marche */
        scelta = -1;
        await AcquistaScooter(wParam - 101 + 78);
        if (scelta !== -1) {
          if (G.ScooterData.stato !== -1) {
            await MessageBox(
              `Per il tuo vecchio scooter da rottamare ti diamo ${MostraSoldi(1000)} di supervalutazione...`,
              'Incentivi',
              MB_OK | MB_ICONINFORMATION,
            );
            G.Soldi += 1000;

            G.ScooterData = { ...ScooterMem[0] }; /* nessuno scooter			*/
            G.benzina = 0; /* serbatoio vuoto	7 Maggio 1998	*/
            G.ScooterData.stato = -1;
          }
          if (ScooterMem[scelta].prezzo > G.Soldi) {
            await MessageBox(
              'Ti piacerebbe comprare lo scooter, vero ?\nPurtroppo, non hai abbastanza soldi...',
              'Non hai abbastanza soldi',
              MB_OK | MB_ICONSTOP,
            );
            if (G.Reputazione > 3) G.Reputazione -= 1;
          } else {
            G.Soldi -= ScooterMem[scelta].prezzo;

            G.ScooterData = { ...ScooterMem[scelta] };
            G.benzina = 20;
            await MessageBox(
              'Fai un giro del quartiere per farti vedere con lo scooter nuovo...',
              'Lo scooter nuovo',
              MB_OK | MB_ICONINFORMATION,
            );
            G.Reputazione += 4;
            if (G.Reputazione > 100) G.Reputazione = 100;
          }
          await Evento();
        }
        c[104]?.set(MostraSoldi(G.Soldi));
      };

      win.body.append(
        h(
          'div',
          { class: 'col' },
          h(
            'div',
            { class: 'azioni' },
            pulsante('Scooter Malagutty', () => compra(101)),
            pulsante('Scooter di altre marche', () => compra(102)),
            h('hr'),
            pulsante('Vendi Scooter', async () => {
              /* 103 */
              if (G.ScooterData.stato !== -1) {
                await VendiScooter();
              } else
                await MessageBox(
                  'Scusa, ma quale scooter avresti intenzione di vendere visto che non ne hai neanche uno ???',
                  'Vendi lo scooter',
                  MB_OK | MB_ICONQUESTION,
                );

              c[104]?.set(MostraSoldi(G.Soldi));
            }),
          ),
          h('div', { class: 'row' }, h('div', { class: 'grow' }, rigaSoldi(c, 'Z1')), pulsanteOk(win)),
        ),
      );

      // WM_INITDIALOG
      c[104]?.set(MostraSoldi(G.Soldi));
    },
  });
}
