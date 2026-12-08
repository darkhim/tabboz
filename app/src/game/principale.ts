/*
 * Tabboz Simulator
 * (C) Copyright 1997-2000 by Andrea Bonomi, Emanuele Caccialanza, Daniele Gazzarri
 * Porting TypeScript di zarrosim.c (finestra principale, Famiglia, Compagnia,
 * Versione 2026 (riscrittura TypeScript, interfaccia touch, web/iOS/Android, correzioni)
 * (C) 2026 Andrea Guglielmo — https://github.com/darkhim/tabboz
 * nomoney, avvio e reset). Licenza GNU GPL v3 o successiva.
 */
import { CELLULRABBONAM, DISCO, PALESTRA, SCOOTER, TABACCAIO, VESTITI } from '../core/costanti';
import {
  ATTESAMAX, CaricaTutto, G, NESSUNO_SCOOTER, SalvaTutto, ao, flags,
} from '../core/state';
import {
  IDYES, MB_ICONHAND, MB_ICONINFORMATION, MB_ICONQUESTION, MB_ICONSTOP, MB_OK, MB_YESNO,
  MessageBox, apriFinestra, campo, h, img, pulsante, pulsanteOk,
  type Finestra, applicaTestoGrande, impostaDopoAzione } from '../core/ui';
import { LoadString, MostraSoldi, TabbozPlaySound, bmp, icona, random } from '../core/util';
import { Bilancio, Dizionario, Guida, aggiornaBilancio, annunciaTraguardi, azzeraAnnunci } from './bilancio';
import { Apri, SalvaConNome } from './salvataggi';
import { About, Configuration, FormatTabboz, Logo, PersonalInfo, Spegnimi } from './altro';
import { Disco } from './disco';
import { Evento } from './eventi';
import { Lavoro } from './lavoro';
import { CalcolaVelocita, Scooter, ScooterMem, n_attivita } from './scooter';
import { CalcolaStudio, Scuola } from './scuola';
import { creaBMPView } from './tabimg';
import { Cellular } from './telefono';
import { Giorno, InfoMese, InfoSettimana } from './tempo';
import { Tipa } from './tipa';
import { RunPalestra, RunTabacchi, RunVestiti, Vestiti } from './vestiti';

// Identificativi dei negozi di vestiti (BAUHOUSE = 80 nel sorgente originale)
const BAUHOUSE = 80;

/** 1 se non esisteva alcun salvataggio (prima esecuzione). */
let firsttime = 0;

//*******************************************************************
// ResetMe - Reset del Tabboz Simulator
//*******************************************************************

export function ResetMe(primavolta: boolean): void {
  flags.TabbozRedraw = 1;
  G.Soldi = 10;
  G.Paghetta = 30;
  G.Reputazione = 0;
  G.Fama = 0;
  G.Rapporti = 0;
  G.Stato = 100;
  G.impegno = 0;
  G.giorni_di_lavoro = 0;
  G.numeroditta = 0;
  G.tfr = 0;
  // Versione 2026: una partita nuova azzera anche bilancio e traguardi.
  G.giorni_giocati = 0;
  G.max_soldi = 0;
  G.max_fama = 0;
  G.max_reputazione = 0;
  G.max_studio = 0;
  G.traguardi = 0;

  G.Residenza = 'Milano';
  G.Nometipa = '';

  G.City = LoadString(400 + random(22));
  G.Street = `${LoadString(450 + random(50))} n. ${1 + random(150)}`;

  for (let i = 1; i < 10; i++) G.voti[i] = 0;
  CalcolaStudio();

  G.x_mese = 9;
  G.x_giorno = 30;
  G.x_giornoset = 1;
  G.x_anno_bisesto = 0;

  G.comp_mese = random(12) + 1;
  G.comp_giorno = random(InfoMese[G.comp_mese - 1].num_giorni) + 1;

  if (primavolta) {
    // La prima volta resetta anche la configurazione...
    G.STARTcmdShow = 1;
    G.timer_active = 1;
    G.sound_active = 1;
    G.euro = 0;
    G.sesso = 'M';
    G.Nome = 'Tizio';
    G.Cognome = 'Caio';
  }

  if (G.sesso === 'F') {
    G.Nome = 'Nessuna';
    G.Cognome = 'In Particolare';
  } else if (G.Nome === 'Nessuna' && G.Cognome === 'In Particolare') {
    // Versione 2026: tornando da tabbozza a tabbozzo restava il nome femminile.
    G.Nome = 'Tizio';
    G.Cognome = 'Caio';
  }

  G.sizze = 0;
  G.current_testa = 0;
  G.current_gibbotto = 0;
  G.current_pantaloni = 0;
  G.current_scarpe = 0;

  G.ScooterData.stato = -1;
  G.AbbonamentData.creditorest = -1;
  G.CellularData.stato = -1;
}

//*******************************************************************
// InitTabboz - avvio del gioco
//*******************************************************************

export async function InitTabboz(): Promise<void> {
  G.Fortuna = 0;
  G.ScooterData = { ...NESSUNO_SCOOTER };
  G.Attesa = ATTESAMAX;
  G.Tempo_trascorso_dal_pestaggio = 0;
  G.current_tipa = 0;

  firsttime = CaricaTutto() ? 0 : 1;
  if (firsttime) ResetMe(true);
  // Valori non salvati dall'originale: ripartono ad ogni avvio.
  G.Attesa = ATTESAMAX;
  G.Tempo_trascorso_dal_pestaggio = 0;
  CalcolaStudio();

  /* Controllo eventuali errori nella data */
  if (G.x_giorno < 1 || G.x_giorno > 31) G.x_giorno = 1;
  if (G.x_mese < 1 || G.x_mese > 12) G.x_mese = 1;
  if (G.x_giornoset < 1 || G.x_giornoset > 7) G.x_giornoset = 1;

  // Per evitare che avanzi di giorno ogni volta che si apre il programma
  G.x_giorno--;
  G.x_giornoset--;
  G.giorni_giocati--; // ...e che conti come giorno giocato
  await Giorno();

  applicaTestoGrande(!!G.testo_grande);
  if (G.STARTcmdShow) await Logo(true);

  // Formattazione iniziale del tabbozzo (scelta del sesso)
  if (firsttime === 1) {
    await FormatTabboz(true);
    SalvaTutto();
  }
}

//*******************************************************************
// Famiglia...
//*******************************************************************

export async function Famiglia(): Promise<void> {
  await apriFinestra({
    title: 'Famiglia',
    icon: icona('ZFAMIGLIA'),
    build(win) {
      const soldi = campo('Soldi:', MostraSoldi(G.Soldi));
      const paghetta = campo('Paghetta:', MostraSoldi(G.Paghetta));

      const aumento = pulsante('Chiedi aumento paghetta', async () => {
        if (G.Studio > 40) {
          if (G.Studio - G.Paghetta + G.Fortuna > 75 + random(50) && G.Paghetta < 96) {
            await MessageBox(
              `Va bene... ti daremo ${MostraSoldi(5)} di paghetta in piu'...`,
              'Aumento paghetta !',
              MB_OK | MB_ICONINFORMATION,
            );
            G.Paghetta += 5;
            await Evento();
          } else {
            await MessageBox(
              "Vedi di scordartelo... Dovra' passare molto tempo prima che ti venga aumentata la paghetta...",
              'Errore irrecuperabile',
              MB_OK | MB_ICONHAND,
            );
            await Evento();
          }
        } else {
          await MessageBox('Quando andrai meglio a scuola, forse...', 'Errore irrecuperabile', MB_OK | MB_ICONHAND);
        }
        paghetta.set(MostraSoldi(G.Paghetta));
      });

      const extra = pulsante('Chiedi soldi extra', async () => {
        if (G.Studio >= 40) {
          if (G.Attesa === 0) {
            G.Attesa = ATTESAMAX;
            G.Soldi += 10;
            await Evento();
          } else {
            await MessageBox(
              'Ma insomma ! Non puoi continuamente chiedere soldi ! Aspetta ancora qualche giorno. Fai qualche cosa di economico nel frattempo...',
              'Non te li diamo',
              MB_OK | MB_ICONHAND,
            );
            await Evento();
          }
        } else {
          await MessageBox(
            `Quando andrai meglio a scuola potrai tornare a chiederci dei soldi, non ora. Ma non lo sai che per la tua vita e' importante studiare, e dovresti impegnarti di piu, perche' quando ti impegni i risultati si vedono, solo che sei svogliat${ao()} e non fai mai nulla, mi ricordo che quando ero giovane io era tutta un altra cosa... allora si' che i giovani studiavano...`,
            'Errore irrecuperabile',
            MB_OK | MB_ICONHAND,
          );
        }
        soldi.set(MostraSoldi(G.Soldi));
      });

      const papa = pulsante(`Papa', mi dai ${MostraSoldi(100)} ?`, async () => {
        TabbozPlaySound(801);
        await MessageBox('Non pensarci neanche lontanamente...', 'Errore irrecuperabile', MB_OK | MB_ICONHAND);
        await Evento();
        soldi.set(MostraSoldi(G.Soldi));
        paghetta.set(MostraSoldi(G.Paghetta));
      });

      win.body.append(
        h('div', { class: 'azioni' }, aumento, extra, papa),
        h('div', { class: 'incasso row' }, img(icona('ZFAMIGLIA')), h('div', { class: 'col grow' }, soldi.el, paghetta.el)),
        pulsanteOk(win),
      );
    },
  });
}

//*******************************************************************
// Compagnia...
//*******************************************************************

export async function Compagnia(): Promise<void> {
  await apriFinestra({
    title: 'Compagnia',
    build(win) {
      const rep = campo('Reputazione:', `${G.Reputazione}/100`);
      const aggiorna = () => rep.set(`${G.Reputazione}/100`);

      const gareggia = pulsante('Gareggia con lo scooter', async () => {
        if (G.ScooterData.stato <= 0) {
          await MessageBox(
            'Con quale scooter vorresti gareggiare, visto che non lo possiedi ?',
            'Gareggia con lo scooter',
            MB_OK | MB_ICONINFORMATION,
          );
          return;
        }
        if (G.ScooterData.attivita !== 1) {
          await MessageBox(
            `Purtroppo non pui gareggiare visto che il tuo scooter e' ${n_attivita[G.ScooterData.attivita]}.`,
            'Gareggia con lo scooter',
            MB_OK | MB_ICONINFORMATION,
          );
          return;
        }

        TabbozPlaySound(701);
        const i = 1 + random(6);
        const i2 = await MessageBox(
          `Accetti la sfida con un tabbozzo che ha un ${ScooterMem[i].nome} ?`,
          'Gareggia con lo scooter',
          MB_YESNO | MB_ICONQUESTION,
        );

        if (G.ScooterData.stato > 30) G.ScooterData.stato -= random(2);

        if (i2 === IDYES) {
          if (ScooterMem[i].speed + 80 + random(40) > G.ScooterData.speed + G.ScooterData.stato + G.Fortuna) {
            // perdi
            if (G.Reputazione > 80) G.Reputazione -= 3;
            if (G.Reputazione > 10) G.Reputazione -= 2;
            await MessageBox(
              "Dopo pochi metri si vede l' inferiorita' del tuo scooter...",
              'Hai perso',
              MB_OK | MB_ICONSTOP,
            );
          } else {
            // vinci
            G.Reputazione += 10;
            if (G.Reputazione > 100) G.Reputazione = 100;
            await MessageBox(
              "Con il tuo scooter, bruci l' avversario in partenza...",
              'Hai vinto',
              MB_OK | MB_ICONINFORMATION,
            );
          }
        } else {
          // Se non accetti la sfida, perdi rep...
          if (G.Reputazione > 80) G.Reputazione -= 3;
          if (G.Reputazione > 10) G.Reputazione -= 2;
        }
        G.benzina -= 5;
        if (G.benzina < 1) G.benzina = 0;
        flags.showscooter = 0;
        await CalcolaVelocita();

        await Evento();
        aggiorna();
      });

      const esci = pulsante('Esci con la compagnia', async () => {
        // Uscendo con la propria compagnia si puo' arrivare solamente a reputazione = 57
        if (G.Reputazione < 57) G.Reputazione += 1;
        if (G.Reputazione < 37) G.Reputazione += 1; // se la rep e' bassa, sale piu' in fretta
        if (G.Reputazione < 12) G.Reputazione += 1;
        await Evento();
        win.close();
      });

      const chiama = pulsante('Chiama la compagnia', async () => {
        if (G.Reputazione < 16) {
          await MessageBox(
            'Con la scarsa reputazione che hai, tutti trovano qualcosa di meglio da fare piuttosto che venire.',
            'Chiama la Compagnia',
            MB_OK | MB_ICONSTOP,
          );
          await Evento();
          return;
        }
        if (G.Tempo_trascorso_dal_pestaggio > 0) {
          if (random(2) === 1) {
            await MessageBox(
              "Dopo aver visto i tuoi amici, chi ti ha picchiato non si fara' piu' vedere in giro x un bel pezzo...",
              'Chiama la Compagnia',
              MB_OK | MB_ICONINFORMATION,
            );
            if (G.Reputazione < 80) G.Reputazione += 3;
          } else {
            await MessageBox(
              "Anche i tuoi amici, al gran completo, vengono sacagnati di botte da chi ti aveva picchiato, accorgendosi cosi' che non sei solo tu ad essere una chiavica, ma lo sono anche loro...",
              'Chiama la Compagnia',
              MB_OK | MB_ICONINFORMATION,
            );
            if (G.Reputazione < 95) G.Reputazione += 5;
          }
          await Evento();
        } else {
          await MessageBox(
            "Visto che non c'e' nessuno da minacciare, tutti se ne vanno avviliti...",
            "Chiama la Compagnia (perche'?)",
            MB_OK | MB_ICONSTOP,
          );
        }
        aggiorna();
      });

      win.body.append(
        h('div', { class: 'col centro' }, img(bmp(1259))),
        h('div', { class: 'azioni' }, gareggia, esci, chiama),
        h('div', { class: 'incasso' }, rep.el),
        pulsanteOk(win),
      );
    },
  });
}

//*******************************************************************
// Nomoney...
//*******************************************************************

export async function nomoney(tipo: number): Promise<void> {
  switch (tipo) {
    case DISCO:
      await MessageBox(
        `Appena entrat${ao()} ti accorgi di non avere abbastanza soldi per pagare il biglietto.\n Un energumeno buttafuori ti deposita gentilmente in un cassonetto della spazzatura poco distante dalla discoteca.`,
        'Bella figura',
        MB_OK | MB_ICONSTOP,
      );
      if (G.Reputazione > 3) G.Reputazione -= 1;
      break;
    case VESTITI:
      await MessageBox(
        `Con cosa avresti intenzione di pagare, stronzett${ao()} ??? Caramelle ???`,
        'Bella figura',
        MB_OK | MB_ICONSTOP,
      );
      if (G.Fama > 12) G.Fama -= 3;
      if (G.Reputazione > 4) G.Reputazione -= 2;
      break;
    case PALESTRA:
      if (G.sesso === 'M') {
        await MessageBox(
          "L' enorme istruttore di bodybulding ultra-palestrato ti suona come una zampogna e ti scaraventa fuori dalla palestra.",
          'Non hai abbastanza soldi...',
          MB_OK | MB_ICONSTOP,
        );
      } else {
        await MessageBox(
          "L' enorme istruttore di bodybulding ultra-palestrato ti scaraventa fuori dalla palestra.",
          'Non hai abbastanza soldi...',
          MB_OK | MB_ICONSTOP,
        );
      }
      if (G.Fama > 14) G.Fama -= 4;
      if (G.Reputazione > 18) G.Reputazione -= 4;
      break;
    case SCOOTER:
      if (G.sesso === 'M') {
        await MessageBox(
          "L' enorme meccanico ti affera con una sola mano, ti riempe di pugni, e non esita a scaraventare te ed il tuo motorino fuori dall' officina.",
          'Non hai abbastanza soldi',
          MB_OK | MB_ICONSTOP,
        );
        if (G.Reputazione > 7) G.Reputazione -= 5;
        if (G.ScooterData.stato > 7) G.ScooterData.stato -= 5;
      } else {
        await MessageBox(
          "Con un sonoro calcio nel culo, vieni buttata fuori dall' officina.",
          'Non hai abbastanza soldi',
          MB_OK | MB_ICONSTOP,
        );
        if (G.Reputazione > 6) G.Reputazione -= 4;
        if (G.Fama > 3) G.Fama -= 2;
      }
      break;
    case TABACCAIO:
      await MessageBox(
        `Fai fuori dal mio locale, brut${ao()} pezzente !, esclama il tabaccaio con un AK 47 in mano...`,
        'Non hai abbastanza soldi...',
        MB_OK | MB_ICONSTOP,
      );
      if (G.Fama > 2) G.Fama -= 1;
      break;
    case CELLULRABBONAM:
      await MessageBox(
        `Forse non ti sei accorto di non avere abbastanza soldi, stronzett${ao()}...`,
        'Non hai abbastanza soldi...',
        MB_OK | MB_ICONSTOP,
      );
      if (G.Fama > 2) G.Fama -= 1;
      break;
  }
}

//*******************************************************************
// Finestra principale
//*******************************************************************

interface VoceMenu {
  label: string | (() => string);
  azione?: () => Promise<void>;
  disabilitata?: boolean;
}

type Menu = { label: string; voci: (VoceMenu | null)[] };

/** Apre la finestra principale: non si chiude finche' l'utente non esce. */
export async function TabbozWndProc(): Promise<void> {
  await apriFinestra({
    title: 'Tabboz Simulator',
    icon: icona('ZARROSIM'),
    class: 'principale',
    onCloseRequest: (win) => chiudi(win),
    build(win) {
      const figura = creaBMPView();
      const nome = h('div', { class: 'campo-valore grow' });
      const nometipa = h('div', { class: 'campo-valore' });
      const rapporti = campo('Rapporto con la tipa');
      const soldi = campo('Soldi');
      const reputazione = campo('Reputazione');
      const fama = campo("Figosita'");
      const studio = campo('Profitto scolastico');
      const nomescooter = h('div', { class: 'campo-valore' });
      const statoscooter = campo('Stato Scooter');
      const calendario = h('div', { class: 'campo-valore grow' });

      /** Aggiorna la finestra principale (AggiornaPrincipale nel sorgente C). */
      const aggiorna = () => {
        nome.textContent = `${G.Nome} ${G.Cognome}`;
        soldi.set(MostraSoldi(G.Soldi));
        fama.set(`${G.Fama}/100`);
        reputazione.set(`${G.Reputazione}/100`);
        studio.set(`${G.Studio}/100`);
        if (G.Rapporti !== 0) {
          nometipa.textContent = G.Nometipa;
          rapporti.set(`${G.Rapporti}/100`);
        } else {
          nometipa.textContent = ' ';
          rapporti.set(' ');
        }
        if (G.ScooterData.stato !== -1) {
          nomescooter.textContent = G.ScooterData.nome;
          statoscooter.set(`${G.ScooterData.stato}/100`);
        } else {
          nomescooter.textContent = ' ';
          statoscooter.set(' ');
        }
        calendario.textContent = `${InfoSettimana[G.x_giornoset - 1].nome} ${G.x_giorno} ${InfoMese[G.x_mese - 1].nome}`;
        const tipaLabel = G.sesso === 'M' ? 'Tipa' : 'Tipo';
        bTipa.textContent = tipaLabel;
        (rapporti.el.firstChild as HTMLElement).textContent =
          G.sesso === 'M' ? 'Rapporto con la tipa' : 'Rapporto con il tipo';
        figura.ridisegna();
        SalvaTutto();
      };

      /** Esegue un'attivita' e poi aggiorna la finestra principale. */
      const esegui = (f: () => Promise<void>) => async () => {
        await f();
        aggiornaBilancio();
        aggiorna();
        await annunciaTraguardi();
      };

      const scuola = async () => {
        if (G.x_vacanza === 0) {
          await Scuola();
        } else {
          await MessageBox('Non puoi andare a scuola in un giorno di vacanza !', 'Scuola', MB_OK | MB_ICONINFORMATION);
        }
      };

      const bTipa = pulsante('Tipa', esegui(Tipa));

      const menu: Menu[] = [
        {
          label: 'File',
          voci: [
            { label: 'Apri...', azione: Apri },
            { label: 'Salva con nome...', azione: SalvaConNome },
            null,
            { label: 'Chiudi...', azione: () => chiudi(win) },
          ],
        },
        {
          label: "Attivita'",
          voci: [
            { label: 'Scooter...', azione: Scooter },
            { label: 'Disco...', azione: Disco },
            null,
            { label: 'Scuola...', azione: scuola },
            { label: 'Lavoro...', azione: Lavoro },
            null,
            { label: 'Compagnia...', azione: Compagnia },
            { label: 'Famiglia...', azione: Famiglia },
            { label: () => (G.sesso === 'M' ? 'Tipa...' : 'Tipo...'), azione: Tipa },
          ],
        },
        {
          label: 'Negozi',
          voci: [
            { label: 'Bau House...', azione: () => RunVestiti(BAUHOUSE) },
            { label: 'Blue Rider...', azione: () => RunVestiti(BAUHOUSE + 4) },
            { label: 'Zoccolaro...', azione: () => RunVestiti(BAUHOUSE + 1) },
            { label: 'Footsmocker...', azione: () => RunVestiti(BAUHOUSE + 2) },
            { label: 'Footsmocker II...', azione: () => RunVestiti(BAUHOUSE + 3) },
            null,
            { label: 'Bar Tabacchi...', azione: RunTabacchi },
            { label: 'Palestra...', azione: RunPalestra },
            { label: 'Telefonino...', azione: Cellular },
          ],
        },
        {
          label: 'Special',
          voci: [
            { label: 'Personal Information...', azione: PersonalInfo },
            { label: 'Bilancio...', azione: Bilancio },
            { label: 'Configuration...', azione: Configuration },
          ],
        },
        {
          label: 'Help',
          voci: [
            { label: 'Come si gioca...', azione: Guida },
            { label: 'Dizionario...', azione: Dizionario },
            { label: 'About Tabboz Simulator...', azione: About },
            { label: 'Startup Logo', azione: () => Logo(false) },
          ],
        },
      ];

      win.el.insertBefore(creaBarraMenu(menu, esegui), win.body);

      win.body.append(
        h(
          'div',
          { class: 'griglia4 p-azioni' },
          pulsante('Scooter', esegui(Scooter)),
          pulsante('Negozi', esegui(Vestiti)),
          pulsante('Disco', esegui(Disco)),
          pulsante('Scuola', esegui(scuola)),
        ),
        h('div', { class: 'row p-nome' }, h('span', null, 'Nome'), nome, pulsante('Lavoro', esegui(Lavoro))),
        h(
          'div',
          { class: 'row corpo-principale' },
          h('div', { class: 'incasso figura' }, figura.el),
          h(
            'div',
            { class: 'col grow dati' },
            h('div', { class: 'row' }, h('div', { class: 'grow' }, nometipa), bTipa),
            rapporti.el,
            h('div', { class: 'griglia2' }, pulsante('Compagnia', esegui(Compagnia)), pulsante('Famiglia', esegui(Famiglia))),
            soldi.el,
            reputazione.el,
            fama.el,
            studio.el,
            nomescooter,
            statoscooter.el,
          ),
        ),
        h('div', { class: 'row p-cal' }, calendario, pulsante('About', esegui(About))),
      );

      // Il click sulla figura (tabimg) puo' cambiare lo stato: riallinea i dati.
      figura.el.addEventListener('tabboz-aggiorna', aggiorna);
      aggiornaBilancio(); // partite salvate prima dei traguardi: allinea senza annunci
      azzeraAnnunci();
      // Record e traguardi vanno rilevati dopo ogni singola azione, non solo al
      // ritorno alla finestra principale (es. scooter comprato e rivenduto).
      impostaDopoAzione(() => void aggiornaBilancio());
      aggiorna();

      /*
       * Timer (9 giugno 1998): nell'originale, con la finestra ridotta a icona,
       * dopo un minuto passava un giorno e la finestra tornava in primo piano.
       * Qui "a icona" diventa "nessuno tocca il gioco": con la sola finestra
       * principale aperta e la pagina visibile, dopo due controlli a vuoto
       * (uno al minuto) passa un giorno.
       */
      let t_random = 1;
      const riposo = (): void => {
        t_random = 1;
      };
      const giornoDaTimer = pulsante('', esegui(Giorno));
      const timer = setInterval(() => {
        if (!win.el.isConnected) {
          clearInterval(timer);
          document.removeEventListener('pointerdown', riposo);
          return;
        }
        if (G.timer_active !== 1 || document.visibilityState !== 'visible') return;
        if (document.querySelectorAll('#desktop > .strato').length !== 1) return;
        if (t_random > 0) {
          t_random--; // Per un altro minuto siamo a posto...
          return;
        }
        t_random = 1;
        giornoDaTimer.click();
      }, 60000);
      document.addEventListener('pointerdown', riposo);
    },
  });
}

async function chiudi(win: Finestra<void>): Promise<void> {
  const scelta = await Spegnimi();
  if (scelta !== 0) {
    SalvaTutto();
    win.close();
  }
}

function creaBarraMenu(
  menu: Menu[],
  esegui: (f: () => Promise<void>) => () => Promise<void>,
): HTMLElement {
  const barra = h('div', { class: 'barra-menu' });
  let aperto: HTMLElement | null = null;
  const chiudiMenu = () => {
    aperto?.classList.remove('aperto');
    aperto = null;
  };
  document.addEventListener('pointerdown', (e) => {
    if (aperto && !barra.contains(e.target as Node)) chiudiMenu();
  });

  for (const m of menu) {
    const lista = h('ul', { class: 'menu-tendina' });
    const voce = h('div', { class: 'menu-titolo' }, h('span', null, m.label), lista);
    if (m.label === 'Help') voce.classList.add('a-destra');
    const titolo = voce.firstElementChild as HTMLElement;
    titolo.tabIndex = 0;
    titolo.setAttribute('role', 'button');
    titolo.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        titolo.click();
        (lista.querySelector('li[tabindex]') as HTMLElement | null)?.focus();
      }
    });
    titolo.addEventListener('click', () => {
      const eraAperto = aperto === voce;
      chiudiMenu();
      if (eraAperto) return;
      // Le etichette dinamiche (Tipa/Tipo) vengono ricalcolate ad ogni apertura.
      lista.replaceChildren(
        ...m.voci.map((v) => {
          if (!v) return h('li', { class: 'separatore' });
          const li = h('li', { class: v.disabilitata ? 'disabilitata' : '' }, typeof v.label === 'string' ? v.label : v.label());
          if (v.azione && !v.disabilitata) {
            const azione = pulsante('', esegui(v.azione));
            li.tabIndex = 0;
            li.setAttribute('role', 'menuitem');
            li.addEventListener('click', () => {
              chiudiMenu();
              azione.click();
            });
            li.addEventListener('keydown', (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                li.click();
              }
            });
          }
          return li;
        }),
      );
      voce.classList.add('aperto');
      aperto = voce;
    });
    barra.append(voce);
  }
  return barra;
}
