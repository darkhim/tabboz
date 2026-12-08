/*
 * Tabboz Simulator, (C) 1997-2000 Andrea Bonomi, Emanuele Caccialanza,
 * Daniele Gazzarri — porting TypeScript, licenza GNU GPL v3 o successiva.
 * Versione 2026 (riscrittura TypeScript, interfaccia touch, web/iOS/Android, correzioni)
 * (C) 2026 Andrea Guglielmo — https://github.com/darkhim/tabboz
 *
 * File C di origine: tipa.c
 * (31 Maggio 1999 - Conversione Tabbozzo -> Tabbozza)
 */
import { G } from '../core/state';
import { random, LoadString, bmp, icona, TabbozPlaySound } from '../core/util';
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
import { Evento } from './eventi';
import { n_attivita, CalcolaVelocita } from './scooter';
import { creaBMPTipa } from './tabimg';

/** Globali C `figTemp` / `nomeTemp` (riempite anche da game/eventi.ts prima di DueDonne). */
export const tipaTemp = { figTemp: 0, nomeTemp: '' };

/** Globale C `descrizione` (riempita da DescrizioneTipa / DescrizioneTipo). */
let descrizione = '';

/**
 * `tipahDlg` + AggiornaTipa(hDlg): riferimento all'aggiornamento del dialogo
 * Tipa attualmente aperto (null = nessun dialogo, come tipahDlg = 0).
 */
let aggiornaDialogoTipa: (() => void) | null = null;

// ------------------------------------------------------------------------------------------
// Tipa...
// ------------------------------------------------------------------------------------------

export async function Tipa(): Promise<void> {
  const M = G.sesso === 'M';
  // spostamento = 0 (risorsa 9, tabbozzo) / 100 (risorsa 190, tabbozza)

  await apriFinestra({
    title: M ? 'Tipa' : 'Tipo',
    icon: icona(M ? 'ZTIPA' : 'REDBABY'),
    build(win) {
      const cNome = campo('Nome:');
      const cFig = campo("Figosita':");
      const cRapporti = campo('Quanto stiamo bene insieme:');
      const cFama = campo("Figosita':");

      // Risorsa 9: controllo BMPTipa (130). Risorsa 190: bitmap fissa 1251.
      const figura = M ? creaBMPTipa(() => AggiornaTipa()) : null;

      // AggiornaTipa(hDlg)
      const aggiorna = (): void => {
        if (G.Rapporti === 0) {
          // Nel C qui c'e' SetDlgItemText(hDlg, 101, "Cerca Tipa"/"Cerca Tipo"):
          // il controllo 101 non esiste in questi dialoghi (il pulsante e' il 110),
          // quindi l'etichetta del pulsante non cambia mai.
          cNome.set('');
          cFig.set('');
          cRapporti.set('');
        } else {
          // (idem: "Cerca Nuova Tipa"/"Cerca Nuovo Tipo" sul controllo 101 inesistente)
          cNome.set(G.Nometipa);
          cFig.set(`${G.FigTipa}`);
          cRapporti.set(`${G.Rapporti}/100`);
        }
        cFama.set(`${G.Fama}/100`);
        figura?.ridisegna();
      };

      const cerca = async (): Promise<void> => {
        // 110: Cerca tipa
        await CercaTipa();
        aggiorna();
      };

      const lascia = async (): Promise<void> => {
        // 111: Lascia tipa
        if (G.Rapporti <= 0) {
          if (G.sesso === 'M')
            await MessageBox(
              'Scusa, che ragazza avresti intenzione di lasciare ???',
              'Lascia Tipa',
              MB_OK | MB_ICONINFORMATION,
            );
          else
            await MessageBox(
              'Scusa, che tipo avresti intenzione di lasciare, visto che sei sola come un cane ???',
              'Lascia Tipo',
              MB_OK | MB_ICONINFORMATION,
            );
          return;
        }

        const tmp = `Sei proprio sicuro di voler lasciare ${G.Nometipa} ?`;
        let lasciaoraddoppia: number;
        if (G.sesso === 'M') lasciaoraddoppia = await MessageBox(tmp, 'Lascia tipa', MB_YESNO | MB_ICONQUESTION);
        else lasciaoraddoppia = await MessageBox(tmp, 'Molla tipo', MB_YESNO | MB_ICONQUESTION);

        if (lasciaoraddoppia === IDYES) {
          TabbozPlaySound(603);
          G.Rapporti = 0;

          if (G.FigTipa >= 79 && G.sesso === 'M') {
            await MessageBox(
              "Appena vengono a sapere quello che hai fatto, i tuoi amici ti prendono a scarpate.\nQualcuno, piu' furbo di te, va a consolarla...",
              'Idiota...',
              MB_OK | MB_ICONINFORMATION,
            );
            G.Reputazione -= 8;
            if (G.Reputazione < 0) G.Reputazione = 0;
          }

          if (G.FigTipa <= 40 && G.sesso === 'M') {
            G.Reputazione += 4;
            if (G.Reputazione > 100) G.Reputazione = 100;
          }

          await Evento();
        }
        aggiorna();
      };

      const telefona = async (): Promise<void> => {
        // 112: Telefona
        if (G.Rapporti <= 0) {
          if (G.sesso === 'M')
            await MessageBox(
              'Scusa, che ragazza vorresti chiamare ???',
              'Non sei molto intelligente...',
              MB_OK | MB_ICONINFORMATION,
            );
          else
            await MessageBox(
              'Scusa, che ragazzo vorresti chiamare, visto che sei sola ???',
              'Non sei molto intelligente...',
              MB_OK | MB_ICONINFORMATION,
            );
          return;
        }

        if (G.Soldi <= 5 && G.AbbonamentData.creditorest < 2 && G.CellularData.stato < 0) {
          await MessageBox(
            'Sei fai ancora una telefonata, ti spezzo le gambe, disse tuo padre con un accetta in mano...',
            'Non toccare quel telefono...',
            MB_OK | MB_ICONSTOP,
          );
        } else {
          TabbozPlaySound(602);
          // 5 Maggio 1999 - Telefono di casa o telefonino ???
          if (G.AbbonamentData.creditorest >= 2 && G.CellularData.stato > -1) G.AbbonamentData.creditorest -= 2;
          // Versione 2026: con il telefonino senza credito e meno di 5 in tasca i soldi
          // andavano sotto zero (nel C, senza segno, diventavano miliardi).
          else G.Soldi = Math.max(0, G.Soldi - 5);

          if (G.Rapporti <= 60) G.Rapporti++;
        }
        aggiorna();
      };

      const esci = async (): Promise<void> => {
        // 113: Esci
        if (G.Rapporti <= 0) {
          if (G.sesso === 'M')
            await MessageBox(
              'Scusa, con che tipa vorresti uscire ???',
              'Non sei molto intelligente...',
              MB_OK | MB_ICONINFORMATION,
            );
          else
            await MessageBox(
              'Scusa, ma con chi vorresti uscire, ???',
              'Non sei molto intelligente...',
              MB_OK | MB_ICONINFORMATION,
            );
          return;
        }

        if (G.ScooterData.stato <= 0 && G.sesso === 'M') {
          await MessageBox(
            "Finche' non comprerai lo scooter, non usciremo piu' insieme...",
            'Compra lo scooter',
            MB_OK | MB_ICONSTOP,
          );
          return;
        }

        if (G.ScooterData.attivita !== 1 && G.sesso === 'M') {
          const buf = `Finche' il tuo scooter restera' ${n_attivita[G.ScooterData.attivita]} non potremo uscire insieme...`;
          await MessageBox(buf, 'Risistema la scooter', MB_OK | MB_ICONINFORMATION);
          return;
        }

        if (G.ScooterData.stato <= 35 && G.sesso === 'M') {
          await MessageBox(
            "Finche' non riparerai lo scooter, non usciremo piu' insieme...",
            'Ripara lo scooter',
            MB_OK | MB_ICONSTOP,
          );
          return;
        }

        if (G.Soldi < 15) {
          if (G.sesso === 'M')
            await MessageBox(
              "Se mi vuoi portare fuori, cerca di avere almeno un po' di soldi...",
              'Sei povero',
              MB_OK | MB_ICONSTOP,
            );
          else
            await MessageBox(
              "Oh tipa... cioe' non posso pagare sempre tutto io, cioe' ohhhh...",
              'Che palle',
              MB_OK | MB_ICONSTOP,
            );
          return;
        }

        G.Soldi -= 15;

        G.Rapporti += 5;
        if (G.Rapporti > 100) G.Rapporti = 100;

        if (G.FigTipa > G.Fama) G.Fama++;
        if (G.Fama > 100) G.Fama = 100;

        G.benzina -= 3;
        if (G.benzina < 1) G.benzina = 0;
        await CalcolaVelocita();

        aggiorna();
      };

      const chiudi = (): void => {
        aggiornaDialogoTipa = null; // tipahDlg = 0; Non si sa' mai...
        win.close();
      };

      win.body.append(
        h(
          'div',
          { class: 'col centro' },
          figura ? figura.el : img(bmp(1251)),
        ),
        h(
          'div',
          { class: 'azioni' },
          pulsante(M ? 'Cerca tipa' : 'Cerca tipo', cerca),
          pulsante(M ? 'Lascia Tipa' : 'Lascia Tipo', lascia),
          pulsante(M ? 'Telefona alla tipa' : 'Telefona al tipo', telefona),
          pulsante(M ? 'Esci con la tipa' : 'Esci con il tipo', esci),
        ),
        h('div', { class: 'incasso col' }, cNome.el, cFig.el, cRapporti.el),
        h(
          'div',
          { class: 'row' },
          h('div', { class: 'incasso row grow' }, img(icona(M ? 'ZTIPA' : 'REDBABY')), h('div', { class: 'grow' }, cFama.el)),
          pulsante('OK', chiudi, 'default'),
        ),
      );

      // WM_INITDIALOG
      aggiorna();
      aggiornaDialogoTipa = aggiorna;
    },
    onCloseRequest(win) {
      aggiornaDialogoTipa = null;
      win.close();
    },
  });
  aggiornaDialogoTipa = null;
}

// ------------------------------------------------------------------------------------------
// Due Donne - 22 Aprile 1999
// ------------------------------------------------------------------------------------------

export async function DueDonne(): Promise<void> {
  const M = G.sesso === 'M'; // risorsa 92 (tabbozzo) / 192 (tabbozza)

  await apriFinestra({
    title: M ? 'Troppe donne...' : 'Troppi uomini...',
    closable: false,
    build(win) {
      // WM_INITDIALOG
      const restoCon = `Resto con ${G.Nometipa}`;
      let preferisco: string;
      if (G.Nometipa === tipaTemp.nomeTemp) {
        // Se le tipe si chiamano tutte e due con lo stesso nome
        if (G.sesso === 'M') preferisco = 'Preferisco quella nuova';
        else preferisco = 'Preferisco quello nuovo';
      } else preferisco = `Preferisco ${tipaTemp.nomeTemp}`;

      const tutteEDue = async (): Promise<void> => {
        // 101: Ottima scelta...
        const nomeTemp = tipaTemp.nomeTemp;
        let tmp: string;
        // (nel C la riga e' spezzata con "\" senza spazio: le due frasi restano attaccate)
        if (G.sesso === 'M')
          tmp =
            `Mentre sei appartato con la ${nomeTemp}, arriva la tua ragazza, ${G.Nometipa}, ti tira uno schiaffo e ti lascia.` +
            `Capendo finalmente di che pasta sei fatto, anche la ${nomeTemp} si allontana...`;
        else
          tmp =
            `${G.Nometipa} viene a sapere che di ${nomeTemp}, gli spacca la faccia e ti molla...` +
            `Dopo questa tragica esperienza anche ${nomeTemp} sparisce...`;

        G.Rapporti = 0;
        G.Reputazione -= 8;
        if (G.Reputazione < 0) G.Reputazione = 0;
        G.Fama -= 4;
        if (G.Fama < 0) G.Fama = 0;

        await MessageBox(tmp, "La vita e' bella", MB_OK | MB_ICONSTOP);
        win.close();
      };

      const quellaNuova = (): void => {
        // 102: Preferisci quella nuova...
        G.Nometipa = tipaTemp.nomeTemp;
        G.FigTipa = tipaTemp.figTemp;
        G.Rapporti = 30 + random(15);
        G.Fama += Math.trunc(G.FigTipa / 10);
        if (G.Fama > 100) G.Fama = 100;
        G.Reputazione += Math.trunc(G.FigTipa / 13);
        if (G.Reputazione > 100) G.Reputazione = 100;
        win.close();
      };

      // IDCANCEL: Resti con la tua vecchia ragazza, bravo...
      const resto = (): void => win.close();

      if (M) {
        win.body.append(
          h(
            'div',
            { class: 'row' },
            img(icona('ZTIPA')),
            h(
              'p',
              { class: 'testo grow centro' },
              'Ti trovi nella imbarazzante(?) situazione di avere 2 ragazze... che cosa fai ???',
            ),
          ),
          h(
            'div',
            { class: 'incasso col' },
            h('p', { class: 'testo centro' }, "Viva l' abbondanza !"),
            pulsante('Le voglio tutte e due !', tutteEDue),
          ),
          h(
            'div',
            { class: 'incasso col' },
            h(
              'p',
              { class: 'testo centro' },
              "Purtoppo avere due ragazze e' troppo anche per uno stallone come il sottoscritto...",
            ),
            pulsante(restoCon, resto),
            pulsante(preferisco, quellaNuova),
          ),
        );
      } else {
        win.body.append(
          h(
            'div',
            { class: 'row' },
            img(icona('REDBABY')),
            h(
              'p',
              { class: 'testo grow centro' },
              "Sei ti sei fermata a riflettere su cio' che hai fatto negli ultimi giorni, ti sarai accorta di essere con due uomini...",
            ),
          ),
          h(
            'div',
            { class: 'incasso col' },
            h('p', { class: 'testo centro' }, 'Una volta che ho a disposizione ben due uonimi...'),
            pulsante('Si !!!!! Li voglio tutti e due !!!', tutteEDue),
          ),
          h(
            'div',
            { class: 'incasso col' },
            h('p', { class: 'testo centro' }, 'Sono una ragazza seria io...'),
            pulsante(restoCon, resto),
            pulsante(preferisco, quellaNuova),
          ),
        );
      }
    },
  });
}

// ------------------------------------------------------------------------------------------
// Cerca Tipa
// ------------------------------------------------------------------------------------------

export async function CercaTipa(): Promise<void> {
  const M = G.sesso === 'M'; // risorsa 91 (tabbozzo) / 191 (tabbozza)

  await apriFinestra({
    title: M ? 'Cerca Tipa' : 'Cerca Tipo',
    closable: false,
    build(win) {
      // WM_INITDIALOG
      let i: number;
      tipaTemp.figTemp = random(71) + 30; // 30 -> 100

      if (G.sesso === 'M') {
        DescrizioneTipa(tipaTemp.figTemp);
        i = 200 + random(20); // 200 -> 219 [nomi tipe]
      } else {
        DescrizioneTipo(tipaTemp.figTemp);
        i = 1200 + random(20); // 1200 -> 1219 [nomi tipi]
      }

      tipaTemp.nomeTemp = LoadString(i);

      const cNome = campo('Nome:', tipaTemp.nomeTemp); // 105
      const cFig = campo("Figosita':", `${tipaTemp.figTemp}/100`); // 106
      const cGiudizio = campo('Giudizio Complessivo:', descrizione); // 107

      const ciProvo = async (): Promise<void> => {
        // 101: Calcola se ce la fa o meno con la tipa...
        // (ordine di valutazione come nel Borland: prima random(50), poi random(30))
        const sx = tipaTemp.figTemp * 2 + random(50);
        const dx = G.Fama + G.Reputazione + random(30);
        if (sx <= dx) {
          // E' andata bene...
          if (G.sesso === 'M')
            await MessageBox(
              'Con il tuo fascino nascosto da tabbozzo, seduci la tipa e ti ci metti insieme.',
              "E' andata bene !",
              MB_OK | MB_ICONINFORMATION,
            );
          else
            await MessageBox(
              "Ora non ti puoi piu' lamentare di essere sola...",
              'Qualcono ti caga...',
              MB_OK | MB_ICONINFORMATION,
            );

          // ...ma comunque controlla che tu non abbia gia' una tipa
          if (G.Rapporti > 0) {
            // hai gia' una tipa..
            await DueDonne();
          } else {
            // bravo, no hai una tipa...
            G.Nometipa = tipaTemp.nomeTemp;
            G.FigTipa = tipaTemp.figTemp;
            G.Rapporti = 30 + random(15);
            G.Fama += Math.trunc(G.FigTipa / 10);
            if (G.Fama > 100) G.Fama = 100;
            G.Reputazione += Math.trunc(G.FigTipa / 13);
            if (G.Reputazione > 100) G.Reputazione = 100;
          }
        } else {
          // 2 di picche...
          TabbozPlaySound(601);
          await DueDiPicche();
        }
        await Evento();
        win.close();
      };

      win.body.append(
        h('div', { class: 'col centro' }, img(bmp(M ? 1210 : 1211))),
        h('div', { class: 'incasso col' }, cNome.el, cFig.el, cGiudizio.el),
        h(
          'div',
          { class: 'row' },
          M ? img(icona('ZTIPA')) : null,
          h(
            'div',
            { class: 'col grow' },
            pulsante('Ci provo !', ciProvo, 'default'),
            pulsante(M ? 'Ritorno a casa...' : 'Addio...', () => win.close()), // IDCANCEL
          ),
        ),
      );
    },
  });
}

// ------------------------------------------------------------------------------------------
// Abbina una descrizione(breve) alla figosita' di una tipa.
// ------------------------------------------------------------------------------------------

export function DescrizioneTipa(f: number): void {
  let buf: string;

  if (f > 97) buf = 'Ultramegafiga';
  else if (f > 90) buf = 'Fighissima';
  else if (f > 83) buf = 'Molto figa';
  else if (f > 72) buf = 'Figa';
  else if (f > 67) buf = 'Abbastanza Figa';
  else if (f > 55) buf = 'Interessante';
  else if (f > 45) buf = 'Passabile';
  else if (f > 35) buf = "Puo' piacere..";
  else buf = "E' un tipo...";

  descrizione = buf;
}

// ------------------------------------------------------------------------------------------
// Abbina una descrizione(breve) alla figosita' di un tipo.
// ------------------------------------------------------------------------------------------

export function DescrizioneTipo(f: number): void {
  let buf: string;

  if (f > 97) buf = 'Ultramegafigo';
  else if (f > 90) buf = 'Bellissimo';
  else if (f > 83) buf = 'Molto figo';
  else if (f > 72) buf = 'Bello';
  else if (f > 67) buf = 'Abbastanza Figo';
  else if (f > 55) buf = 'Interessante';
  else if (f > 45) buf = 'Passabile';
  else if (f > 35) buf = "Puo' piacere..";
  else buf = 'Inutile...';

  descrizione = buf;
}

// ------------------------------------------------------------------------------------------
// 2 di picche (la vita e' bella...)
// ------------------------------------------------------------------------------------------

export async function DueDiPicche(): Promise<void> {
  await apriFinestra({
    title: "Oggi e' un giorno fortunato",
    closable: false,
    build(win) {
      // WM_INITDIALOG - un giorno fortunato...
      let i: number;
      G.DDP++; // log due di picche...
      G.Reputazione -= 2; // decremento reputazione
      if (G.Reputazione < 0) G.Reputazione = 0;

      G.Fama -= 2; // decremento figosita'
      if (G.Fama < 0) G.Fama = 0;

      if (G.sesso === 'M') i = 300 + random(20); // 300 -> 319 [sfighe varie]
      else i = 1300 + random(20); // 1300 -> 1319 [sfighe varie]

      const testo = LoadString(i); // 105

      i = 0;

      // 201: click sull'immagine
      const figura = img(bmp(1201));
      let occupata = false;
      figura.addEventListener('click', () => {
        if (occupata) return;
        i++;
        if (i > 5) {
          occupata = true;
          const tmp = `Fino ad ora hai preso ${G.DDP} due di picche !\nNon ti preoccupare, capita a tutti di prendere qualche due di picche nella vita ...`;
          void MessageBox(tmp, "La vita e' bella...", MB_OK | MB_ICONINFORMATION).finally(() => {
            occupata = false;
          });
          i = 0;
        }
      });

      win.body.append(
        h(
          'div',
          { class: 'incasso row' },
          figura,
          h('p', { class: 'testo grow' }, testo),
        ),
        pulsanteOk(win, 'Ci rinuncio...'),
      );
    },
  });
}

// ------------------------------------------------------------------------------------------
// AggiornaTipa
// ------------------------------------------------------------------------------------------

/** Aggiorna il dialogo Tipa aperto (se c'e'): equivalente di AggiornaTipa(tipahDlg). */
export function AggiornaTipa(): void {
  aggiornaDialogoTipa?.();
}

// ------------------------------------------------------------------------------------------
// 4 gennaio 1999
// ------------------------------------------------------------------------------------------

export async function MostraSalutieBaci(): Promise<void> {
  await apriFinestra({
    title: 'Buon natale...',
    build(win) {
      // 205 (click sull'immagine), IDOK, IDCANCEL: chiude
      const figura = img(bmp(1205));
      figura.addEventListener('click', () => win.close());
      win.body.append(h('div', { class: 'col centro' }, figura));
    },
  });
}
