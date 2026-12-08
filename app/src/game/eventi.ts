/*
 * Tabboz Simulator
 * (C) Copyright 1997-2000 by Andrea Bonomi, Emanuele Caccialanza, Daniele Gazzarri
 * Porting TypeScript di eventi.c. Licenza GNU GPL v3 o successiva.
 * Versione 2026 (riscrittura TypeScript, interfaccia touch, web/iOS/Android, correzioni)
 * (C) 2026 Andrea Guglielmo — https://github.com/darkhim/tabboz
 */
import { G, NESSUNO_SCOOTER, SalvaTutto, ao, flags } from '../core/state';
import {
  IDNO, IDYES, MB_ICONINFORMATION, MB_ICONQUESTION, MB_ICONSTOP, MB_OK, MB_YESNO, MessageBox,
  apriFinestra, h, img, pulsanteOk,
} from '../core/ui';
import { LoadString, TabbozPlaySound, bmp, random } from '../core/util';
import { CalcolaStudio, MaterieNomi } from './scuola';
import { Giorno } from './tempo';
import { liquidaTFR } from './tfr';
import { DueDonne, tipaTemp } from './tipa';

/** EVENTI CASUALI: avanza di un giorno e applica gli effetti quotidiani. */
export async function Evento(): Promise<void> {
  let i: number;

  if (G.Fortuna < 0) G.Fortuna = 0; // prima che qualcuno bari...
  if (G.Fortuna > 100) G.Fortuna = 100;

  await Giorno();

  if (G.Tempo_trascorso_dal_pestaggio > 0) G.Tempo_trascorso_dal_pestaggio--;

  /* Sigarette -------------------------------------------------------- */
  if (G.sizze > 0) {
    G.sizze--;
    if (G.sizze === 0) {
      await MessageBox(
        'Apri il tuo pacchetto di sigarette e lo trovi disperatamente vuoto...',
        'Sei senza sigarette !',
        MB_OK | MB_ICONSTOP,
      );
      if (G.Reputazione > 10) G.Reputazione -= 3;
    } else if (G.sizze < 3) {
      await MessageBox('Ti accorgi che stai per finire le tue sizze.', 'Sigarette...', MB_OK | MB_ICONINFORMATION);
    }
  }

  /* Cellulare -------------------------------------------------------- */
  if (G.AbbonamentData.creditorest > 0 && G.CellularData.stato > -1) {
    G.AbbonamentData.creditorest -= 1;
    if (G.Fama < 55) G.Fama++;
    if (G.AbbonamentData.creditorest === 0) {
      await MessageBox(
        'Cerchi di telefonare e ti accorgi di aver finito i soldi a tua disposizione...',
        'Telefonino',
        MB_OK | MB_ICONSTOP,
      );
    } else if (G.AbbonamentData.creditorest < 3) {
      await MessageBox(
        'Ti accorgi che stai per finire la ricarica del tuo telefonino.',
        'Telefonino',
        MB_OK | MB_ICONINFORMATION,
      );
    }
  }

  if (G.CellularData.stato === 1) {
    // Cellulare 'morente'...
    G.CellularData.stato = -1;
    await MessageBox(
      'Dopo una vita di duro lavoro, a furia di prendere botte, il tuo cellulare si spacca...',
      'Telefonino',
      MB_OK | MB_ICONSTOP,
    );
  }

  /* Rapporti Tipa ---------------------------------------------------- */
  if (G.Rapporti > 3) {
    i = random(5) - 3;
    if (i > 0) G.Rapporti--;
  }

  if (G.Rapporti > 0 && G.Rapporti < 98) {
    i = random((G.Rapporti + G.Fortuna + G.Fama) * 3 + 1) + 1;
    if (i < 11) {
      // da 1 a 10, la donna ti molla...
      TabbozPlaySound(603);
      G.Rapporti = 0;
      G.FigTipa = 0;
      if (G.sesso === 'M') {
        await MessageBox(LoadString(1040 + i), 'La tipa ti molla...', MB_OK | MB_ICONSTOP);
      } else {
        await MessageBox(LoadString(1340 + i), 'Vieni mollata...', MB_OK | MB_ICONSTOP);
      }
      G.Reputazione -= 11 - i; // quelle con numero piu' basso sono peggiori...
      if (G.Reputazione < 0) G.Reputazione = 0;
    }
  }

  /* Lavoro ----------------------------------------------------------- */
  if (G.impegno > 3) {
    i = random(7) - 3;
    if (i > 0) G.impegno--;
  }

  if (G.numeroditta > 0) {
    i = random(G.impegno * 2 + G.Fortuna * 3);
    if (i < 2) {
      // perdi il lavoro
      const perso = { stipendio: G.stipendio, giorni: G.giorni_di_lavoro };
      G.impegno = 0;
      G.giorni_di_lavoro = 0;
      G.stipendio = 0;
      G.numeroditta = 0;
      TabbozPlaySound(504);
      await MessageBox(
        `Un bel giorno ti svegli e scopri di essere stat${ao()} licenziat${ao()}.`,
        'Perdi il lavoro...',
        MB_OK | MB_ICONSTOP,
      );
      // Versione 2026: anche da licenziato ti spetta il TFR.
      G.stipendio = perso.stipendio;
      G.giorni_di_lavoro = perso.giorni;
      await liquidaTFR();
      G.stipendio = 0;
      G.giorni_di_lavoro = 0;
    }
  }

  /* Paghetta --------------------------------------------------------- */
  if (G.x_giornoset === 6) {
    // Il Sabato c'e' la paghetta...
    if (G.Studio >= 45) {
      G.Soldi += G.Paghetta;
      if (G.Studio >= 80) {
        TabbozPlaySound(1100);
        G.Soldi += G.Paghetta;
        await MessageBox(
          'Visto che vai bene a scuola, ti diamo il doppio della paghetta...',
          'Paghetta settimanale',
          MB_OK | MB_ICONINFORMATION,
        );
      }
    } else {
      TabbozPlaySound(1200);
      G.Soldi += Math.trunc(G.Paghetta / 2);
      await MessageBox(
        "Finche' non andrai bene a scuola, ti daremo solo meta' della paghetta...",
        'Paghetta settimanale',
        MB_OK | MB_ICONINFORMATION,
      );
    }
  }

  /* Eventi casuali --------------------------------------------------- */
  const caso = random(100 + G.Fortuna * 2);

  if (caso >= 1 && caso <= 10) {
    // -------------- Metalloni e Manovali ------------------------------
    if (G.sesso !== 'F') {
      // Se sei una tipa non vieni pestata...
      G.Reputazione -= caso;
      if (G.Reputazione < 0) G.Reputazione = 0;
      await MostraMetallone(100 + random(6)); // 100 - 105
      G.Tempo_trascorso_dal_pestaggio = 5;
    }
  } else if (caso >= 11 && caso <= 20) {
    // -------------- Scooter --------------------------------------------
    if (G.ScooterData.stato !== -1 && G.ScooterData.attivita === 1) {
      if (G.CellularData.stato > -1) {
        // A furia di prendere botte, il cellulare si spacca...
        G.CellularData.stato -= random(8);
        if (G.CellularData.stato < 0) G.CellularData.stato = 0; // 0 = 'morente', -1 = 'morto'
      }

      if (caso < 17) {
        G.ScooterData.stato -= 35;
        await MostraMetallone(106); // Camionista
      } else {
        G.ScooterData.stato -= 20;
        await MostraMetallone(107); // Muro !
      }

      G.Reputazione -= 2;
      if (G.Reputazione < 0) G.Reputazione = 0;

      if (G.ScooterData.stato <= 0) {
        await MessageBox(
          "Quando ti rialzi ti accorgi che il tuo scooter e' ormai ridotto ad un ammasso di rottami.",
          'Scooter Distrutto',
          MB_OK | MB_ICONSTOP,
        );
        G.ScooterData = { ...NESSUNO_SCOOTER };
      }
    }
  } else if (caso >= 21 && caso <= 30) {
    // -------------- Figosita' (i casi piu' bassi sono i piu' gravi) ----
    if (caso <= 23) G.Fama -= 5;
    if (caso <= 25) G.Fama -= 1;
    if (caso <= 27) G.Fama -= 1;
    await MessageBox(LoadString(1000 + caso), `Sei fortunat${ao()}...`, MB_OK | MB_ICONSTOP);
    G.Fama -= 2;
    if (G.Fama < 0) G.Fama = 0;
  } else if (caso >= 31 && caso <= 40) {
    // -------------- Skuola ---------------------------------------------
    // Durante i giorni di vacanza non ci sono eventi riguardanti la scuola
    if (G.x_vacanza === 0) {
      i = random(9) + 1;
      await MessageBox(LoadString(1000 + caso) + MaterieNomi[i], 'Scuola...', MB_OK | MB_ICONSTOP);
      if (G.voti[i] >= 2) G.voti[i] -= 2;
      CalcolaStudio();
      flags.ScuolaRedraw = 1;
    }
  } else if (caso === 41 || caso === 42) {
    // -------------- Una tipa/o ci prova... -----------------------------
    await QualcunoCiProva();
  } else if (caso === 43 || caso === 44) {
    // -------------- Domande inutili... ---------------------------------
    if (G.Rapporti > 0 && G.sesso === 'M') {
      if (caso === 43) {
        i = await MessageBox('Mi ami ???', 'Domande inutili della Tipa...', MB_YESNO | MB_ICONQUESTION);
        if (i !== IDYES) {
          await MessageBox(
            "Sei sempre il solito stronzo.. non capisco perche' resto ancora con uno come cosi'...",
            'Risposta sbagliata...',
            MB_OK | MB_ICONSTOP,
          );
          G.Rapporti -= 45;
          if (G.Rapporti < 5) G.Rapporti = 5;
        }
      } else {
        i = await MessageBox('Ma sono ingrassata ???', 'Domande inutili della Tipa...', MB_YESNO | MB_ICONQUESTION);
        if (i !== IDNO) {
          await MessageBox(
            'Sei un bastardo, non capisci mai i miei problemi...',
            'Risposta sbagliata...',
            MB_OK | MB_ICONSTOP,
          );
          G.Rapporti -= 20;
          if (G.Rapporti < 5) G.Rapporti = 5;
        }
      }
    }
  } else if (caso === 49 || caso === 50) {
    // -------------- Vari ed eventuali ----------------------------------
    if (G.CellularData.stato > -1) {
      G.CellularData.stato -= random(8);
      if (G.CellularData.stato < 0) G.CellularData.stato = 0;
      await MessageBox('Il telefonino di cade di tasca e vola per terra...', 'Telefonino', MB_OK | MB_ICONSTOP);
    }
  }

  SalvaTutto();
}

async function QualcunoCiProva(): Promise<void> {
  if (G.Fama < 35) return; // Figosita' < 35 = nessuna speranza...

  tipaTemp.figTemp = random(G.Fama - 30) + 30; // Figosita' minima tipa = 30...
  let testo: string;
  if (G.sesso === 'M') {
    tipaTemp.nomeTemp = LoadString(200 + random(20)); // nomi tipe
    testo = `Una tipa, di nome ${tipaTemp.nomeTemp} (Figosita' ${tipaTemp.figTemp}/100), ci prova con te'...\nCi stai ???`;
  } else {
    tipaTemp.nomeTemp = LoadString(1200 + random(20)); // nomi tipi
    testo = `Una tipo, di nome ${tipaTemp.nomeTemp} (Figosita' ${tipaTemp.figTemp}/100), ci prova con te'...\nCi stai ???`;
  }

  if ((await MessageBox(testo, 'Qualcuno ti caga...', MB_YESNO)) === IDNO) {
    if (tipaTemp.figTemp >= 79 && G.Rapporti < 1 && G.sesso === 'M') {
      // Se non hai gia' una tipa e rifiuti una figona...
      await MessageBox(
        'Appena vengono a sapere che non ti vuoi mettere insieme ad una figona come quella, i tuoi amici ti prendono a scarpate.',
        'Idiota...',
        MB_OK | MB_ICONSTOP,
      );
      G.Reputazione -= 4;
      if (G.Reputazione < 0) G.Reputazione = 0;
    }
    return;
  }

  if (G.Rapporti > 0) {
    // hai gia' una tipa...
    await DueDonne();
  } else {
    // bravo, non hai una tipa...
    G.Nometipa = tipaTemp.nomeTemp;
    G.FigTipa = tipaTemp.figTemp;
    G.Rapporti = 45 + random(15);
    G.Fama += Math.trunc(G.FigTipa / 10);
    if (G.Fama > 100) G.Fama = 100;
    G.Reputazione += Math.trunc(G.FigTipa / 13);
    if (G.Reputazione > 100) G.Reputazione = 100;
  }
}

interface Rissa {
  titolo: string;
  immagine: number;
  /** `{via}` viene sostituito con una via a caso */
  testo: string;
}

const RISSE: Record<number, Rissa> = {
  100: {
    titolo: 'Rissa con un metallaro', immagine: 1280,
    testo: 'Cerchi la rissa con un metallaro che passa in {via} e lui ti spacca tutte le ossa.',
  },
  101: {
    titolo: 'Rissa con un metallaro', immagine: 1281,
    testo: 'Incontri un metallaro in {via} lo minacci e lui ti spacca tutte le ossa.',
  },
  102: {
    titolo: 'Rissa con un metallaro', immagine: 1282,
    testo: 'Insulti un gruppo di metallari che passano in {via} e uno di questi ti spacca le ossa.',
  },
  103: {
    titolo: 'Rissa con un metallaro', immagine: 1283,
    testo: 'Cerchi la rissa con un metallaro e lui ti spacca tutte le ossa.',
  },
  104: {
    titolo: 'Rissa con un metallaro', immagine: 1284,
    testo: 'Mentre cammini per {via} cerchi la rissa con un metallaro e lui ti spacca tutte le ossa.',
  },
  105: {
    titolo: 'Fai incazzare un manovale', immagine: 1286,
    testo: "Senza un preciso motivo, prendi per il culo un manovale che, essendo privo di senso dell' umorismo, ti fa' a pezzi.",
  },
  106: {
    titolo: 'Fai incazzare un camionista', immagine: 1285,
    testo: 'Facendo il pirla con lo scooter in {via} riesci a fare incazzare un camionista.',
  },
  107: {
    titolo: 'Incidente', immagine: 1287,
    testo: "Mentre giri per la citta' con il tuo scooter, incontri sfortunatamente un muro...",
  },
};

/**
 * MOSTRA METALLONE: non e' solo per i metalloni, serve per tutte le finestre
 * con un'immagine, un [OK] ed un nome casuale di via.
 */
export async function MostraMetallone(numero: number): Promise<void> {
  const r = RISSE[numero];
  let via = LoadString(450 + random(50));
  via = via.charAt(0).toLowerCase() + via.slice(1); // "via..." al posto di "Via..."
  TabbozPlaySound(1400);
  await apriFinestra({
    title: r.titolo,
    build(win) {
      win.body.append(
        h('div', { class: 'col centro' }, img(bmp(r.immagine))),
        h('p', { class: 'testo' }, r.testo.replace('{via}', via)),
        pulsanteOk(win),
      );
    },
  });
}
