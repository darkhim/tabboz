/*
 * Tabboz Simulator, (C) 1997-2000 Andrea Bonomi, Emanuele Caccialanza,
 * Daniele Gazzarri — porting TypeScript, licenza GNU GPL v3 o successiva.
 * Versione 2026 (riscrittura TypeScript, interfaccia touch, web/iOS/Android, correzioni)
 * (C) 2026 Andrea Guglielmo — https://github.com/darkhim/tabboz
 *
 * File C di origine: vestiti.c
 * (31 Maggio 1999 - Conversione Tabbozzo -> Tabbozza)
 */
import { G, flags, ao } from '../core/state';
import { random, LoadString, MostraSoldi, bmp, icona, TabbozPlaySound } from '../core/util';
import {
  h,
  img,
  pulsante,
  campo,
  apriFinestra,
  pulsanteOk,
  MessageBox,
  MB_OK,
  MB_YESNO,
  MB_ICONSTOP,
  MB_ICONQUESTION,
  MB_ICONINFORMATION,
  IDYES,
} from '../core/ui';
import { VESTITI, TABACCAIO, PALESTRA } from '../core/costanti';
import { Evento } from './eventi';
import { InfoMese } from './tempo';
import { nomoney } from './principale';
import { Cellular } from './telefono';

/* Per una questione di svogliatezza del programmatore, l'originale usava STSCOOTER anche x i vestiti. */
/* Qui restano solo i campi usati: fama e prezzo.                                                      */

interface Roba {
  fama: number;
  prezzo: number;
}

const VestitiMem: Roba[] = [
  { fama: 0, prezzo: 0 }, //    "---"
  { fama: 8, prezzo: 348 }, // -- Giubbotto "Fatiscenza"
  { fama: 9, prezzo: 378 }, //
  { fama: 7, prezzo: 298 }, //
  { fama: 8, prezzo: 248 }, //    Giacca di pelle (3 Nuovi Giubbotti)
  { fama: 9, prezzo: 378 }, //    Fatiscenza verde
  { fama: 10, prezzo: 418 }, //   Fatiscenza bianco
  { fama: 3, prezzo: 90 }, //  -- Pantaloni gessati

  { fama: 5, prezzo: 170 }, //    Pantaloni tuta
  { fama: 6, prezzo: 248 }, //    Pantaloni in plastika
  { fama: 5, prezzo: 190 }, //    Pantaloni scacchiera 21 giugno 1999

  { fama: 4, prezzo: 122 }, // -- Scarpe da tabbozzi...
  { fama: 6, prezzo: 220 }, //    Buffalo
  { fama: 2, prezzo: 58 }, //     Scarpe da tabbozzi...
  { fama: 4, prezzo: 142 }, //    NUOVE Scarpe da tabbozzi...   23 Aprile 1998
  { fama: 4, prezzo: 142 }, //    ""		""
  { fama: 5, prezzo: 166 }, //    ""		""
  { fama: 6, prezzo: 230 }, //    Nuove Buffalo
];

/* Abbonamenti Palestra ---------------------------------------------------------------------------- */

const PalestraMem: Roba[] = [
  { fama: 0, prezzo: 50 }, //  Un mese	21 Apr 1998
  { fama: 8, prezzo: 270 }, // Sei mesi
  { fama: 9, prezzo: 500 }, // Un anno
  { fama: 9, prezzo: 14 }, //  Una lampada
];

/* Sigarette --------------------------------------------------------------------------------------- */

interface Sizza {
  speed: number; // condensato
  cc: number; // nicotina * 10 ( 7 = nicotina 0.7, 10 = nicotina 1 )
  fama: number;
  prezzo: number;
  nome: string;
}

const SizeMem: Sizza[] = [
  { speed: 5, cc: 5, fama: 2, prezzo: 6, nome: 'Barclay' },
  { speed: 8, cc: 7, fama: 1, prezzo: 6, nome: 'Camel' },
  { speed: 7, cc: 6, fama: 2, prezzo: 6, nome: 'Davidoff Superior Lights' },
  { speed: 7, cc: 6, fama: 2, prezzo: 6, nome: 'Davidoff Mildnes' },
  { speed: 13, cc: 9, fama: 2, prezzo: 6, nome: 'Davidoff Classic' },
  { speed: 9, cc: 7, fama: 1, prezzo: 5, nome: 'Diana Blu' },
  { speed: 12, cc: 9, fama: 1, prezzo: 5, nome: 'Diana Rosse' },
  { speed: 8, cc: 7, fama: 0, prezzo: 6, nome: 'Dunhill Lights' },
  { speed: 7, cc: 5, fama: 0, prezzo: 6, nome: 'Merit' },
  { speed: 14, cc: 10, fama: 0, prezzo: 6, nome: 'Gauloises Blu' },
  { speed: 7, cc: 6, fama: 0, prezzo: 6, nome: 'Gauloises Rosse' },
  { speed: 13, cc: 10, fama: 1, prezzo: 6, nome: 'Unlucky Strike' },
  { speed: 9, cc: 7, fama: 1, prezzo: 6, nome: 'Unlucky Strike Lights' },
  { speed: 8, cc: 6, fama: 2, prezzo: 6, nome: 'Malborro Medium' }, // dovrebbero essere come le lights 4 Marzo 1999
  { speed: 12, cc: 9, fama: 2, prezzo: 6, nome: 'Malborro Rosse' },
  { speed: 8, cc: 6, fama: 2, prezzo: 6, nome: 'Malborro Lights' },
  { speed: 11, cc: 10, fama: 0, prezzo: 5, nome: 'NS Rosse' },
  { speed: 9, cc: 8, fama: 0, prezzo: 5, nome: 'NS Mild' },
  { speed: 9, cc: 7, fama: 1, prezzo: 5, nome: 'Poll Mon Blu' },
  { speed: 12, cc: 9, fama: 1, prezzo: 5, nome: 'Poll Mon Rosse' },
  { speed: 12, cc: 10, fama: 2, prezzo: 6, nome: 'Philip Morris' },
  { speed: 4, cc: 4, fama: 2, prezzo: 6, nome: 'Philip Morris Super Light' },
  { speed: 10, cc: 9, fama: 1, prezzo: 5, nome: 'Armadis' },
  { speed: 11, cc: 9, fama: 0, prezzo: 5, nome: 'Winston' },
];

/* Variabile globale `scelta` dell'originale */
let scelta = 0;

/* Contenuto dei dialoghi dei negozi (risorse 80-86): id del radio (= 100 + indice in VestitiMem), */
/* bitmap mostrata e testo descrittivo.                                                            */

interface Articolo {
  id: number;
  bitmap: number;
  testo?: string;
}

interface Negozio {
  titolo: string;
  articoli: Articolo[];
  nota?: string;
}

const Negozi: Record<number, Negozio> = {
  80: {
    titolo: 'Bau House',
    articoli: [
      {
        id: 101,
        bitmap: 1501,
        testo:
          'Giubbotto originale "Fatiscenza", elegante e raffinato, e\' adatto a tutte le occasioni, dalla serata con gli amici, alle feste piu\' esclusive.',
      },
      {
        id: 102,
        bitmap: 1502,
        testo:
          'Giubbotto "Fatiscenza", nella sua nuova versione, per essere sempre in linea con i tempi che cambiano.',
      },
      {
        id: 103,
        bitmap: 1503,
        testo:
          "Ecco qualcosa per i piu' ricercati!\nCome puo' mancare nell' armadio un vestito come questo ???\nCompratelo subito, non ve ne pentirete.",
      },
    ],
  },
  81: {
    titolo: 'Zoccolaro',
    articoli: [
      {
        id: 107,
        bitmap: 1521,
        testo:
          "Pantaloni gessati stile anni '30, comunque sono tornati di moda ed ogni zarro che si rispetti doverebbe averne un paio.",
      },
      {
        id: 108,
        bitmap: 1522,
        testo:
          "Pantaloni per il tempo libero firmati da una delle marche piu' prestigiose e costose di abbigliamento sportivo.",
      },
      {
        id: 109,
        bitmap: 1523,
        testo:
          "Pantaloni realizzati da uno dei piu' eccentrici e stravaganti stilisti del momento utilizzando fibra di bottiglie di plastica reciclate.",
      },
      {
        id: 110,
        bitmap: 1524,
        testo: 'Hai sempre sognato di essere\nuna scacchiera ?? Eccoti accontentato !\nRealizzati in 100% acrilico.',
      },
    ],
  },
  82: {
    titolo: 'Footsmocker',
    articoli: [
      {
        id: 111,
        bitmap: 1541,
        testo:
          "Comode ed eleganti, dalla linea Old style, se avete un po' di soldi da buttare, dovete assolutemente comprarle.",
      },
      {
        id: 112,
        bitmap: 1542,
        testo:
          "Il massimo della tendenza per i giovani d' oggi !\nQueste scarpe, scomode e brutte, fanno sicuramente per voi !",
      },
      {
        id: 113,
        bitmap: 1543,
        testo:
          'Volete essere alla moda spendendo poco ???\nQueste scarpe rialzate con mattoni forati sono quello che ci vuole per voi !',
      },
    ],
  },
  83: {
    titolo: 'Footsmocker II',
    articoli: [
      {
        id: 114,
        bitmap: 1544,
        testo:
          "Stile e semplicita' in una scarpa dal desing moderno, disponibile nei colori tenui e delicati o sgargianti e decisi.",
      },
      { id: 115, bitmap: 1545 },
      {
        id: 116,
        bitmap: 1546,
        testo:
          "E per chi volesse osare ancora di piu', ecco la nuova colorazione Tendenza, per non passare inosservati.",
      },
      {
        id: 117,
        bitmap: 1547,
        testo:
          "Come poteva mancare il massimo della tendenza per i giovani d' oggi nella nuova colorazione Prugna?",
      },
    ],
  },
  84: {
    titolo: 'Blue Riders',
    articoli: [
      { id: 104, bitmap: 1504, testo: "Giacca di pelle... cos' altro dire ?" },
      {
        id: 105,
        bitmap: 1505,
        testo: 'Giubbotto "Fatiscenza" Green Line*, per tutti quelli che possono permetterselo.',
      },
      {
        id: 106,
        bitmap: 1506,
        testo:
          '"Fatiscenza White" con una comoda imbottitura in piumino sintetico *, e\' adatto per tutte le stagioni.',
      },
    ],
    nota: '* Tutti i giubbotti della linea "Fatiscenza" sono fatti con materiali altamente infiammabili, da tenere lontano da fonti di calore...',
  },
  // Versione femminile di "Bau House"
  85: {
    titolo: 'Bau House',
    articoli: [
      {
        id: 101,
        bitmap: 1508,
        testo:
          "Ecco qualcosa per le piu' ricercate!\nCome puo' mancare nell' armadio un vestito come questo ???\nCompratelo subito !!!",
      },
      {
        id: 102,
        bitmap: 1509,
        testo:
          'Qualcosa di classico per andare in giro tutti i giorni... nei colori grigio neutro, grigio pece, grigio scuro, grigiastro e grigio.',
      },
      {
        id: 103,
        bitmap: 1510,
        testo:
          'Siete delle appassionate sportive che non potete vivere senza un famoso marchio stampato addosso ???',
      },
    ],
  },
  // Versione femminile di "Blue Rider"
  86: {
    titolo: 'Blue Riders',
    articoli: [
      {
        id: 104,
        bitmap: 1511,
        testo: "Ti senti uscita dagli anni '70 anche se non sai neanche che cosa sono stati ???",
      },
      { id: 105, bitmap: 1512, testo: "Una bella maglietta firmata e un po' tarocca ti manca, vero ?" },
      {
        id: 106,
        bitmap: 1513,
        testo:
          "Un capo imbottito adatto a tutte le stagioni, specialmente l'inverno. Per tutte quelle che non hanno paura del mal di gola.",
      },
    ],
  },
};

/********************************************************************/
/* Vestiti...                                                       */
/********************************************************************/

/* Vestito da Babbo Natale... 11 Marzo 1999 */
const COSTO_VESTITO_NATALIZIO = 58;

export async function Vestiti(): Promise<void> {
  /* WM_INITDIALOG: come nell'originale i soldi vengono scritti PRIMA dell'eventuale offerta natalizia */
  /* (quindi dopo l'acquisto del vestito restano quelli vecchi fino alla prossima azione).             */
  const soldi = campo('Soldi:', MostraSoldi(G.Soldi));

  if (G.x_mese === 12 && G.Soldi >= COSTO_VESTITO_NATALIZIO)
    if (G.x_giorno > 14 && G.x_giorno < 25 && G.current_gibbotto !== 19 && G.current_pantaloni !== 19) {
      const risposta = await MessageBox(
        `Vuoi comperare, per ${MostraSoldi(COSTO_VESTITO_NATALIZIO)}, un meraviglioso vestito da Babbo Natale ?`,
        'Offerte Natalizie...',
        MB_YESNO | MB_ICONQUESTION,
      );
      if (risposta === IDYES) {
        G.current_gibbotto = 19;
        G.current_pantaloni = 19;
        flags.TabbozRedraw = 1; // E' necessario ridisegnare l' immagine del Tabbozzo...
        G.Soldi -= COSTO_VESTITO_NATALIZIO;
      }
    }

  await apriFinestra({
    title: 'Negozi',
    build(win) {
      const negozio = (etichetta: string, wParam: number) =>
        pulsante(etichetta, async () => {
          await RunVestiti(wParam - 21);
          soldi.set(MostraSoldi(G.Soldi));
        });

      win.body.append(
        h(
          'div',
          { class: 'azioni' },
          negozio('Bau House', 101), // MAKEINTRESOURCE 80
          negozio('Blue Rider', 105), // MAKEINTRESOURCE 84
          negozio('Zoccolaro', 102), // MAKEINTRESOURCE 81
          negozio('Footsmocker', 103), // MAKEINTRESOURCE 82
          negozio('Footsmocker II', 104), // MAKEINTRESOURCE 83
        ),
        h(
          'div',
          { class: 'azioni' },
          pulsante('Bar Tabacchi', async () => {
            await RunTabacchi();
            soldi.set(MostraSoldi(G.Soldi));
          }),
          pulsante('Palestra', async () => {
            await RunPalestra();
            soldi.set(MostraSoldi(G.Soldi));
          }),
          pulsante('Telefonino', async () => {
            await Cellular();
            soldi.set(MostraSoldi(G.Soldi));
          }),
        ),
        soldi.el,
        pulsanteOk(win),
      );
    },
  });
}

//*******************************************************************
// Routine per il pagamento di qualunque cosa...
//*******************************************************************

async function PagaQualcosa(): Promise<void> {
  if (scelta !== 0) {
    if (VestitiMem[scelta].prezzo > G.Soldi) {
      await nomoney(VESTITI);
    } else {
      G.Soldi -= VestitiMem[scelta].prezzo;

      switch (scelta) {
        /* 25 Febbraio 1999 */
        case 1:
        case 2:
        case 3:
        case 4:
        case 5:
        case 6:
          G.current_gibbotto = scelta;
          break;
        case 7:
        case 8:
        case 9:
        case 10:
          G.current_pantaloni = scelta - 6;
          break;
        case 11:
        case 12:
        case 13:
        case 14:
        case 15:
        case 16:
        case 17:
          G.current_scarpe = scelta - 10;
          break;
      }

      flags.TabbozRedraw = 1; // E' necessario ridisegnare l' immagine del Tabbozzo...

      G.Fama += VestitiMem[scelta].fama;
      if (G.Fama > 100) G.Fama = 100;
    }
    await Evento();
  }
}

//*******************************************************************
// Routine di acquisto generica
//*******************************************************************

async function CompraQualcosa(numero: number): Promise<void> {
  const negozio = Negozi[numero];
  if (!negozio) return;

  await apriFinestra({
    title: negozio.titolo,
    icon: icona('SCOOTER'),
    build(win) {
      /* WM_INITDIALOG */
      scelta = 0;

      const elenco = h('div', { class: 'col' });
      for (const a of negozio.articoli) {
        const id = `vestiti_${numero}_${a.id}`;
        const radio = h('input', { type: 'radio', name: `vestiti_${numero}`, id });
        radio.addEventListener('change', () => {
          if (radio.checked) scelta = a.id - 100;
        });
        elenco.append(
          h(
            'div',
            { class: 'col centro incasso' },
            img(bmp(a.bitmap)),
            /* l'etichetta del radio e' il prezzo (SetDlgItemText(hDlg, i, MostraSoldi(...))) */
            h(
              'div',
              { class: 'field-row' },
              radio,
              h('label', { htmlFor: id }, MostraSoldi(VestitiMem[a.id - 100].prezzo)),
            ),
            a.testo ? h('p', { class: 'testo' }, a.testo) : null,
          ),
        );
      }

      win.body.append(
        elenco,
        ...(negozio.nota ? [h('p', { class: 'testo' }, negozio.nota)] : []),
        campo('Soldi:', MostraSoldi(G.Soldi)).el,
        campo("Figosita':", `${G.Fama}/100`).el,
        h(
          'div',
          { class: 'griglia2' },
          pulsante(
            'OK',
            async () => {
              await PagaQualcosa();
              win.close();
            },
            'default',
          ),
          pulsante('Annulla', () => {
            scelta = 0;
            win.close();
          }),
        ),
      );
    },
    onCloseRequest(win) {
      scelta = 0;
      win.close();
    },
  });
}

//*******************************************************************
// Tabaccaio ! (che centra tra i vestiti ??? Come procedura e' simile...)
//*******************************************************************

async function Tabaccaio(): Promise<void> {
  await apriFinestra({
    title: 'Bar Tabacchi',
    icon: icona('ZTABACCHI'),
    build(win) {
      /* WM_INITDIALOG */
      TabbozPlaySound(203);
      scelta = -1; // Fino alla 0.8.51pr c'era un bug che non faceva comprare le Barclay...

      const descrizione = h('p', { class: 'testo incasso bianco', style: 'min-height: 62px' });
      descrizione.textContent = `Che sigarette vuoi, ragazz${ao()} ?`;

      const pacchetti: HTMLImageElement[] = [];
      const scaffale = h('div', {
        style: 'display: grid; grid-template-columns: repeat(6, 1fr); gap: 2px; justify-items: center',
      });
      for (let wParam = 400; wParam <= 423; wParam++) {
        const p = img(bmp(wParam + 1000), SizeMem[wParam - 400].nome);
        p.addEventListener('click', () => {
          scelta = wParam - 400;
          const tmp = LoadString(wParam + 1000);
          // Versione 2026: l'originale non mostrava mai il prezzo del pacchetto.
          const titolo = `${SizeMem[scelta].nome} - ${MostraSoldi(SizeMem[scelta].prezzo)}`;

          let tmp_descrizione: string;
          if (SizeMem[scelta].cc === 0) {
            /* Se i valori sono impostati a 0, non li scrive */
            tmp_descrizione = `${titolo}\n${tmp}`;
          } else {
            const quot = Math.trunc(SizeMem[scelta].cc / 10);
            const rem = SizeMem[scelta].cc % 10;
            tmp_descrizione = `${titolo}\n${tmp}Condensato: ${SizeMem[scelta].speed} Nicotina: ${quot}.${rem}`;
          }

          descrizione.textContent = tmp_descrizione;
          /* evidenzia il pacchetto scelto (nell'originale il bottone-bitmap prendeva il focus) */
          for (const altro of pacchetti) altro.style.outline = '';
          p.style.outline = '1px dotted #000';
        });
        pacchetti.push(p);
        scaffale.append(p);
      }

      win.body.append(
        scaffale,
        descrizione,
        campo('Soldi:', MostraSoldi(G.Soldi)).el,
        campo('Sizze:', `${G.sizze}`).el,
        h(
          'div',
          { class: 'griglia2' },
          pulsante(
            'OK',
            async () => {
              if (scelta !== -1) {
                if (SizeMem[scelta].prezzo > G.Soldi) {
                  await nomoney(TABACCAIO);
                } else {
                  G.Soldi -= SizeMem[scelta].prezzo;
                  G.Fama += SizeMem[scelta].fama;
                  if (G.Fama > 100) G.Fama = 100;
                  G.sizze += 20;
                }
                const i = random(8) + 600; // 600 -> 607
                await MessageBox(LoadString(i), 'ART. 46 L. 29/12/1990 n. 428', MB_OK | MB_ICONINFORMATION);

                await Evento();
              }

              win.close();
            },
            'default',
          ),
          pulsante('Annulla', () => {
            scelta = -1;
            win.close();
          }),
        ),
      );
    },
    onCloseRequest(win) {
      scelta = -1;
      win.close();
    },
  });
}

//*******************************************************************
// Palestra ! (che centra tra i vestiti ??? Come procedura e' simile...)
//*******************************************************************

async function Palestra(): Promise<void> {
  await apriFinestra({
    title: 'Palestra',
    icon: icona('ZPALESTRA'),
    build(win) {
      const soldi = campo('Soldi:');
      const fama = campo("Figosita':");
      const scadenza = h('div', { class: 'incasso centro' }, 'Nessun Abbonamento');
      const abbronzatura = h('div', { class: 'incasso centro' });

      function AggiornaPalestra(): void {
        soldi.set(MostraSoldi(G.Soldi));
        fama.set(`${G.Fama}/100`);

        if (G.scad_pal_giorno < 1) {
          scadenza.textContent = 'Nessun Abbonamento';
        } else {
          scadenza.textContent = `Scadenza abbonamento: ${G.scad_pal_giorno} ${InfoMese[G.scad_pal_mese - 1].nome}`;
        }

        // Scrive il grado di abbronzatura... 4 Marzo 1999
        let tmp: string;
        switch (G.current_testa) {
          case 1:
            tmp = 'Abbronzatura Lieve';
            break;
          case 2:
            tmp = 'Abbronzatura Media';
            break;
          case 3:
            tmp = 'Abbronzatura Pesante';
            break;
          case 4:
            tmp = `Carbonizzat${ao()}...`;
            break;
          default:
            tmp = `Non abbronzat${ao()}`;
        }
        abbronzatura.textContent = tmp;
      }

      const vaiInPalestra = pulsante('Vai in palestra', async () => {
        if (G.scad_pal_giorno < 1) {
          await MessageBox(
            'Prima di poter venire in palestra devi fare un abbonamento !',
            'Palestra',
            MB_OK | MB_ICONINFORMATION,
          );
        } else {
          TabbozPlaySound(201);
          if (G.Fama < 82) G.Fama++;
          await EventiPalestra();
          AggiornaPalestra();
          /* Evento(hDlg); */
        }
      });

      const lampada = pulsante('Lampada', async () => {
        if (PalestraMem[3].prezzo > G.Soldi) {
          await nomoney(PALESTRA);
        } else {
          if (G.current_testa < 3) {
            G.current_testa++; // Grado di abbronzatura
            if (G.Fama < 20) G.Fama++; // Da 0 a 3 punti in piu' di fama
            if (G.Fama < 45) G.Fama++; // ( secondo quanta se ne ha gia')
            if (G.Fama < 96) G.Fama++;
          } else {
            G.current_testa = 4; // Carbonizzato...
            if (G.Fama > 8) G.Fama -= 8;
            if (G.Reputazione > 5) G.Reputazione -= 5;
            await MessageBox(
              "L' eccessiva esposizione del tuo corpo ai raggi ultravioletti, provoca un avanzato grado di carbonizzazione e pure qualche piccola mutazione genetica...",
              'Lampada',
              MB_OK | MB_ICONSTOP,
            );
          }
          flags.TabbozRedraw = 1; // E' necessario ridisegnare l' immagine del Tabbozzo...

          TabbozPlaySound(202);
          G.Soldi -= PalestraMem[3].prezzo;
        }
        const i = random(5 + G.Fortuna);
        if (i === 0) await Evento();
        AggiornaPalestra();
      });

      // Abbonamenti
      const abbonamento = (etichetta: string, wParam: number) =>
        pulsante(etichetta, async () => {
          if (G.scad_pal_giorno > 0) {
            await MessageBox(
              "Hai gia' un abbonamento, perche' te ne serve un altro ???",
              'Palestra',
              MB_OK | MB_ICONINFORMATION,
            );
            return;
          }

          if (PalestraMem[wParam - 115].prezzo > G.Soldi) {
            await nomoney(PALESTRA);
            return;
          } else {
            G.Soldi -= PalestraMem[wParam - 115].prezzo;
          }

          switch (wParam) {
            case 115:
              G.scad_pal_mese = G.x_mese + 1; // UN MESE
              G.scad_pal_giorno = G.x_giorno;
              if (G.scad_pal_mese > 12) G.scad_pal_mese -= 12;
              // Quello che segue evita che la palestra scada un giorno tipo il 31 Febbraio
              if (G.scad_pal_giorno > InfoMese[G.scad_pal_mese - 1].num_giorni)
                G.scad_pal_giorno = InfoMese[G.scad_pal_mese - 1].num_giorni;
              break;

            case 116:
              G.scad_pal_mese = G.x_mese + 6; // SEI MESI
              G.scad_pal_giorno = G.x_giorno;
              if (G.scad_pal_mese > 12) G.scad_pal_mese -= 12;
              // Quello che segue evita che la palestra scada un giorno tipo il 31 Febbraio
              if (G.scad_pal_giorno > InfoMese[G.scad_pal_mese - 1].num_giorni)
                G.scad_pal_giorno = InfoMese[G.scad_pal_mese - 1].num_giorni;
              break;

            case 117:
              G.scad_pal_mese = G.x_mese; // UN ANNO ( meno un giorno...)
              G.scad_pal_giorno = G.x_giorno - 1;
              if (G.scad_pal_giorno < 1) {
                G.scad_pal_mese--;
                if (G.scad_pal_mese < 1) G.scad_pal_mese += 12;
                G.scad_pal_giorno = InfoMese[G.scad_pal_mese - 1].num_giorni;
              }
              break;
          }

          await Evento();
          AggiornaPalestra();
        });

      /* WM_INITDIALOG */
      AggiornaPalestra();
      const prezzo = (i: number) => h('div', { class: 'centro' }, MostraSoldi(PalestraMem[i].prezzo));

      win.body.append(
        h('div', { class: 'col centro' }, img(bmp(1240))),
        vaiInPalestra,
        h(
          'fieldset',
          null,
          h('legend', null, 'Prezzi abbonamenti palestra'),
          h(
            'div',
            { class: 'griglia3' },
            prezzo(0),
            prezzo(1),
            prezzo(2),
            abbonamento('1 mese', 115),
            abbonamento('6 mesi', 116),
            abbonamento('1 anno', 117),
          ),
        ),
        scadenza,
        h('div', { class: 'griglia2' }, lampada, h('div', { class: 'col centro' }, prezzo(3))),
        abbronzatura,
        soldi.el,
        fama.el,
        pulsanteOk(win),
      );
    },
  });
}

export async function RunTabacchi(): Promise<void> {
  if (G.x_vacanza !== 2) {
    // 19 Mar 98 - Tabaccaio
    await Tabaccaio();
  } else {
    await MessageBox(
      'Rimani fisso a guardare la saracinesca del tabaccaio inrimediabilmente chiusa...',
      'Bar Tabacchi',
      MB_OK | MB_ICONINFORMATION,
    );
  }
}

export async function RunPalestra(): Promise<void> {
  if (G.x_vacanza !== 2) {
    // 20 Mar 98 - Palestra
    await Palestra();
  } else {
    await MessageBox(
      "Il tuo fisico da atleta dovra' aspettare... visto che oggi la palestra e' chiusa...",
      'Palestra',
      MB_OK | MB_ICONINFORMATION,
    );
  }
}

export async function RunVestiti(numero: number): Promise<void> {
  // Versione femminile di "Bau House" e "Blue Rider"
  if (numero === 80 && G.sesso === 'F') numero = 85;
  if (numero === 84 && G.sesso === 'F') numero = 86;

  if (G.x_vacanza !== 2) {
    // 26 Feb 98... finalmente i negozi sono chiusi durante le vacanze...
    if (numero < 82) TabbozPlaySound(204);
    else TabbozPlaySound(205);

    await CompraQualcosa(numero); // La funzione e' uguale x tutti...
  } else {
    await MessageBox(`Oh, tip${ao()}... i negozi sono chiusi di festa...`, 'Vestiti', MB_OK | MB_ICONINFORMATION);
  }
}

/********************************************************************/
/* EVENTI PALESTRA - 14 Luglio 1998                                 */
/********************************************************************/

export async function EventiPalestra(): Promise<void> {
  const i = random(29 + Math.trunc(G.Fortuna / 2));

  if (i > 9) return; /* eventi: 0 - 10) */

  await MessageBox(LoadString(1100 + i), 'Palestra...', MB_OK | MB_ICONSTOP);

  if (G.Reputazione > 10) G.Reputazione -= 4;
}
