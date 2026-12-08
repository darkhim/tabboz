/*
 * Tabboz Simulator
 * (C) Copyright 1997-2000 by Andrea Bonomi, Emanuele Caccialanza, Daniele Gazzarri
 * Porting TypeScript di tempo.c. Licenza GNU GPL v3 o successiva.
 * Versione 2026 (riscrittura TypeScript, interfaccia touch, web/iOS/Android, correzioni)
 * (C) 2026 Andrea Guglielmo — https://github.com/darkhim/tabboz
 */
import { G, ao, flags, un_una } from '../core/state';
import {
  MB_ICONINFORMATION, MB_ICONSTOP, MB_OK, MessageBox, apriFinestra, h, img, pulsanteOk,
} from '../core/ui';
import { MostraSoldi, TabbozPlaySound, bmp, icona } from '../core/util';
import { MaterieNomi } from './scuola';
import { maturaTFR } from './tfr';

export interface Mese {
  nome: string;
  num_giorni: number;
}

export const InfoMese: Mese[] = [
  { nome: 'Gennaio', num_giorni: 31 },
  { nome: 'Febbraio', num_giorni: 28 },
  { nome: 'Marzo', num_giorni: 31 },
  { nome: 'Aprile', num_giorni: 30 },
  { nome: 'Maggio', num_giorni: 31 },
  { nome: 'Giugno', num_giorni: 30 },
  { nome: 'Luglio', num_giorni: 31 },
  { nome: 'Agosto', num_giorni: 31 },
  { nome: 'Settembre', num_giorni: 30 },
  { nome: 'Ottobre', num_giorni: 31 },
  { nome: 'Novembre', num_giorni: 30 },
  { nome: 'Dicembre', num_giorni: 31 },
];

export const InfoSettimana: Mese[] = [
  { nome: "Lunedi'", num_giorni: 0 },
  { nome: "Martedi'", num_giorni: 0 },
  { nome: "Mercoledi'", num_giorni: 0 },
  { nome: "Giovedi'", num_giorni: 0 },
  { nome: "Venerdi'", num_giorni: 0 },
  { nome: 'Sabato', num_giorni: 0 },
  { nome: 'Domenica', num_giorni: 1 },
];

interface Vacanza {
  nome: string;
  giorno: number;
  mese: number;
  descrizione: string;
}

const InfoVacanze: Vacanza[] = [
  { nome: 'Capodanno', giorno: 1, mese: 1, descrizione: "Oggi e' capodanno !" },
  { nome: 'Epifania', giorno: 6, mese: 1, descrizione: 'Epifania...' },
  { nome: 'Anniversario Liberazione', giorno: 25, mese: 4, descrizione: 'Oggi mi sento liberato' },
  {
    nome: 'Festa dei lavoratori', giorno: 1, mese: 5,
    descrizione: 'Nonostante nella tua vita, tu non faccia nulla, oggi fai festa anche tu...',
  },
  { nome: 'Ferragosto', giorno: 15, mese: 8, descrizione: "Oggi e' ferragosto..." },
  { nome: 'Tutti i Santi', giorno: 1, mese: 11, descrizione: "Figata, oggi e' vacanza..." },
  { nome: "Sant' Ambrogio", giorno: 7, mese: 12, descrizione: 'Visto che siamo a Milano, oggi facciamo festa.' },
  { nome: 'Immacolata Concezione', giorno: 8, mese: 12, descrizione: "Oggi e' festa..." },
  { nome: 'Natale', giorno: 25, mese: 12, descrizione: 'Buon Natale !!!' },
  { nome: 'Santo Stefano', giorno: 26, mese: 12, descrizione: 'Buon Santo Stefano...' },
];

/** Avanza di un giorno: calendario, stipendio, palestra, vacanze. */
export async function Giorno(): Promise<void> {
  // Versione 2026: nell'originale Attesa non veniva mai decrementata, quindi i
  // soldi extra non venivano mai concessi. Ora cala di uno al giorno.
  if (G.Attesa > 0) G.Attesa--;
  G.giorni_giocati++;

  G.x_giorno++;
  if (G.x_giorno > InfoMese[G.x_mese - 1].num_giorni) {
    if (G.x_mese === 2 && G.x_anno_bisesto === 1 && G.x_giorno === 29) {
      await MessageBox('Anno bisesto, anno funesto...', 'Anno Bisestile', MB_OK | MB_ICONSTOP);
    } else {
      G.x_giorno = 1;
      G.x_mese += 1;
    }
  }

  if (G.x_mese > 12) {
    G.x_mese = 1;
    // Versione 2026: nel C c'era `x_anno_bisesto = +1` (non `+= 1`), per cui dal
    // secondo anno in poi ogni anno risultava bisestile. Ora il ciclo e' di 4 anni.
    G.x_anno_bisesto += 1;
    if (G.x_anno_bisesto > 3) G.x_anno_bisesto = 0;
  }

  G.x_giornoset++;
  if (G.x_giornoset > 7) {
    G.x_giornoset = 1;
    if (G.current_testa > 0) {
      G.current_testa--; // ogni 7 giorni diminuisce l'abbronzatura
      flags.TabbozRedraw = 1;
    }
  }

  /* ---------------> S T I P E N D I O <--------------- */
  if (G.impegno > 0) {
    G.giorni_di_lavoro += 1;
    if (G.x_giorno === 27 && G.giorni_di_lavoro > 3) {
      const stipendietto =
        G.giorni_di_lavoro > 29 ? G.stipendio : Math.trunc((G.stipendio * G.giorni_di_lavoro) / 30);
      G.giorni_di_lavoro = 1;
      await MessageBox(
        `Visto che sei stat${ao()} ${un_una()} brav${ao()} dipendente sottomess${ao()}, ora ti arriva il tuo misero stipendio di ${MostraSoldi(stipendietto)}`,
        'Stipendio !',
        MB_OK | MB_ICONINFORMATION,
      );
      G.Soldi += stipendietto;
      maturaTFR(stipendietto); // Versione 2026
    }
  }

  /* ---------------> P A L E S T R A <--------------- */
  if (G.scad_pal_mese === G.x_mese && G.scad_pal_giorno === G.x_giorno) {
    await MessageBox(
      "E' appena scaduto il tuo abbonamento della palestra...",
      'Palestra',
      MB_OK | MB_ICONINFORMATION,
    );
    G.scad_pal_giorno = 0;
    G.scad_pal_mese = 0;
  }

  /* Calcola i giorni di vacanza durante l'anno */
  G.x_vacanza = 0;
  G.current_tipa = 0;

  switch (G.x_mese) {
    case 1: // Gennaio: vacanze di Natale
      if (G.x_giorno < 7) {
        G.x_vacanza = 1;
        if (G.Rapporti > 0) G.current_tipa = 1; // tipa vestita da Babbo Natale
      }
      break;

    case 6: // Giugno
      if (G.x_giorno === 15) {
        await MessageBox(
          'Da domani iniziano le vacanza estive !',
          'Ultimo giorno di scuola',
          MB_OK | MB_ICONINFORMATION,
        );
      }
      if (G.x_giorno === 22) await MostraPagella();
      if (G.x_giorno > 15) G.x_vacanza = 1;
      break;

    case 7: // Luglio e
    case 8: // Agosto
      G.x_vacanza = 1;
      if (G.Rapporti > 93 && G.FigTipa > 95) G.current_tipa = 2; // tipa al mare
      break;

    case 9: // Settembre
      if (G.x_giorno < 15) G.x_vacanza = 1;
      if (G.x_giorno === 15) {
        await MessageBox(
          'Questa mattina devi tornare a scuola...',
          'Primo giorno di scuola',
          MB_OK | MB_ICONINFORMATION,
        );
        G.Studio = 0; // azzera le materie
        for (let i = 1; i < 10; i++) G.voti[i] = 0;
      }
      break;

    case 12: // Dicembre
      if (G.x_giorno > 22) {
        G.x_vacanza = 1; // vacanze di Natale
        if (G.Rapporti > 0) G.current_tipa = 1;
      }
      if (G.x_giorno === 25) {
        if (G.current_pantaloni === 19 && G.current_gibbotto === 19) {
          await MessageBox(
            'Con il tuo vestito da Babbo Natale riesci a stupire tutti...',
            'Natale...',
            MB_OK | MB_ICONINFORMATION,
          );
          G.Fama += 20;
          if (G.Fama > 100) G.Fama = 100;
        }
      }
      if (G.x_giorno === 28 && (G.current_pantaloni === 19 || G.current_gibbotto === 19)) {
        await MessageBox(
          "Natale e' gia' passato... Togliti quel dannato vestito...",
          'Natale...',
          MB_OK | MB_ICONINFORMATION,
        );
        G.Fama -= 5;
        if (G.Fama < 0) G.Fama = 0;
      }
      break;
  }

  /* Domeniche e festivita' varie: vacanze di tipo 2 (chiusi anche i negozi) */
  if (G.x_giornoset === 7) G.x_vacanza = 2;

  for (const v of InfoVacanze) {
    if (v.mese === G.x_mese && v.giorno === G.x_giorno) {
      await MessageBox(v.descrizione, v.nome, MB_OK | MB_ICONINFORMATION);
      G.x_vacanza = 2;
    }
  }
}

/** Pagella di fine anno (dialogo 110). */
async function MostraPagella(): Promise<void> {
  let k = 0; // materie insufficienti (contano doppio se gravemente insufficienti)
  for (let i = 1; i < 10; i++) {
    if (G.voti[i] < 6) k++;
    if (G.voti[i] < 4) k++;
  }
  let risultato: string;
  if (k > 4) {
    TabbozPlaySound(401);
    risultato = `NON ammess${ao()}`; // bocciata/o
  } else {
    risultato = `ammess${ao()}`; // promossa/o
    G.Soldi += 200;
  }

  await apriFinestra({
    title: 'Pagella',
    icon: icona('ZPAGELLA'),
    build(win) {
      const righe = [];
      for (let i = 1; i < 10; i++) {
        righe.push(h('tr', null, h('td', null, `${MaterieNomi[i]}:`), h('td', { class: 'voto' }, G.voti[i])));
      }
      // Condotta: piu' uno e' figo, piu' sembra un bravo ragazzo...
      righe.push(h('tr', null, h('td', null, 'Condotta:'), h('td', { class: 'voto' }, G.Fama > 75 ? '8' : '9')));
      win.body.append(
        img(bmp(1249)),
        h('table', { class: 'pagella incasso bianco' }, h('tbody', null, righe)),
        h('div', { class: 'row' }, img(icona('ZPAGELLA')), h('div', { class: 'grow grassetto centro' }, risultato)),
        pulsanteOk(win),
      );
    },
  });
}
