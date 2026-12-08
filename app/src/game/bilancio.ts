/*
 * Tabboz Simulator
 * Versione 2026 (riscrittura TypeScript, interfaccia touch, web/iOS/Android, correzioni)
 * (C) 2026 Andrea Guglielmo — https://github.com/darkhim/tabboz
 * Licenza GNU GPL v3 o successiva.
 *
 * Bilancio della partita, traguardi e guida rapida. Non esistevano
 * nell'originale e non cambiano le regole: leggono soltanto lo stato.
 */
import { G } from '../core/state';
import { MB_ICONINFORMATION, MB_OK, MessageBox, apriFinestra, h, pulsanteOk } from '../core/ui';
import { MostraSoldi, icona } from '../core/util';

interface Traguardo {
  nome: string;
  descrizione: string;
  raggiunto(): boolean;
}

/** L'ordine e' fisso: la posizione e' il bit salvato in G.traguardi. Aggiungere solo in fondo. */
export const TRAGUARDI: Traguardo[] = [
  { nome: 'Motorizzato', descrizione: 'Compra uno scooter', raggiunto: () => G.ScooterData.stato > -1 },
  { nome: 'Sempre connesso', descrizione: 'Compra un telefonino', raggiunto: () => G.CellularData.stato > -1 },
  { nome: 'Accoppiato', descrizione: 'Trova la tipa (o il tipo)', raggiunto: () => G.Rapporti > 0 },
  { nome: 'Anima gemella', descrizione: 'Rapporto a 100/100', raggiunto: () => G.Rapporti >= 100 },
  { nome: 'Busta paga', descrizione: 'Trova un lavoro', raggiunto: () => G.numeroditta > 0 },
  { nome: 'Secchione', descrizione: 'Profitto scolastico ad almeno 80/100', raggiunto: () => G.Studio >= 80 },
  { nome: 'Figo della compagnia', descrizione: "Figosita' a 100/100", raggiunto: () => G.Fama >= 100 },
  { nome: 'Rispettato', descrizione: 'Reputazione a 100/100', raggiunto: () => G.Reputazione >= 100 },
  { nome: 'Pieno di grana', descrizione: 'Arriva a un milione di lire (500€)', raggiunto: () => G.Soldi >= 1000 },
  { nome: 'Veterano', descrizione: 'Gioca per un anno intero', raggiunto: () => G.giorni_giocati >= 365 },
];

/**
 * Aggiorna i massimi e ritorna i traguardi appena raggiunti.
 * Va chiamata dopo ogni azione (la chiama la finestra principale).
 */
/** Traguardi raggiunti ma non ancora annunciati al giocatore. */
let daAnnunciare: Traguardo[] = [];

export function aggiornaBilancio(): Traguardo[] {
  G.max_soldi = Math.max(G.max_soldi, G.Soldi);
  G.max_fama = Math.max(G.max_fama, G.Fama);
  G.max_reputazione = Math.max(G.max_reputazione, G.Reputazione);
  G.max_studio = Math.max(G.max_studio, G.Studio);
  const nuovi: Traguardo[] = [];
  TRAGUARDI.forEach((t, i) => {
    const bit = 1 << i;
    if (!(G.traguardi & bit) && t.raggiunto()) {
      G.traguardi |= bit;
      nuovi.push(t);
    }
  });
  daAnnunciare.push(...nuovi);
  return nuovi;
}

/** Scarta gli annunci in sospeso (partite salvate prima dei traguardi). */
export function azzeraAnnunci(): void {
  daAnnunciare = [];
}

/** Avvisa dei traguardi appena raggiunti (uno alla volta). */
export async function annunciaTraguardi(): Promise<void> {
  const nuovi = daAnnunciare;
  daAnnunciare = [];
  for (const t of nuovi) {
    await MessageBox(`Traguardo raggiunto: ${t.nome} !\n${t.descrizione}.`, 'Bilancio', MB_OK | MB_ICONINFORMATION);
  }
}

/** Special > Bilancio... */
export async function Bilancio(): Promise<void> {
  aggiornaBilancio();
  await apriFinestra({
    title: 'Bilancio',
    icon: icona('ZARROSIM'),
    build(win) {
      const riga = (etichetta: string, valore: string): HTMLElement =>
        h('tr', null, h('td', null, etichetta), h('td', { class: 'destra' }, valore));
      const anni = Math.floor(G.giorni_giocati / 365);
      const giorni = G.giorni_giocati % 365;
      const durata = anni > 0 ? `${anni} ann${anni === 1 ? 'o' : 'i'} e ${giorni} giorni` : `${giorni} giorni`;
      const fatti = TRAGUARDI.filter((_, i) => G.traguardi & (1 << i)).length;

      win.body.append(
        h(
          'fieldset',
          null,
          h('legend', null, `${G.Nome} ${G.Cognome}`),
          h(
            'table',
            { class: 'bilancio' },
            riga('Tempo di gioco', durata),
            riga('Soldi (massimo)', `${MostraSoldi(G.Soldi)} (${MostraSoldi(G.max_soldi)})`),
            riga("Figosita' (massimo)", `${G.Fama} (${G.max_fama})`),
            riga('Reputazione (massimo)', `${G.Reputazione} (${G.max_reputazione})`),
            riga('Profitto scolastico (massimo)', `${G.Studio} (${G.max_studio})`),
          ),
        ),
        h(
          'fieldset',
          null,
          h('legend', null, `Traguardi: ${fatti} su ${TRAGUARDI.length}`),
          h(
            'ul',
            { class: 'traguardi' },
            ...TRAGUARDI.map((t, i) => {
              const ok = !!(G.traguardi & (1 << i));
              return h('li', { class: ok ? 'fatto' : '' }, h('b', null, `${ok ? '✔' : '☐'} ${t.nome}`), ` — ${t.descrizione}`);
            }),
          ),
        ),
        h('div', { class: 'mb-pulsanti' }, pulsanteOk(win)),
      );
    },
  });
}

/** Help > Come si gioca... */
export async function Guida(): Promise<void> {
  await apriFinestra({
    title: 'Come si gioca',
    icon: icona('ZARROSIM'),
    build(win) {
      const p = (titolo: string, testo: string): HTMLElement => h('p', { class: 'testo' }, h('b', null, `${titolo} `), testo);
      win.body.append(
        h(
          'div',
          { class: 'guida' },
          p('Lo scopo.', "Sei un tabbozzo (o una tabbozza) di periferia: devi farti rispettare, essere alla moda, trovare la tipa e non farti bocciare. Non c'e' una fine: conta quanto in alto arrivi. Lo vedi in Special > Bilancio."),
          p('Il tempo.', 'Quasi ogni azione fa passare un giorno, e ogni giorno puo\' succedere qualcosa. Se lasci il gioco fermo, dopo un paio di minuti il giorno passa da solo.'),
          p('Soldi.', 'Arrivano dalla paghetta del sabato (Famiglia) e dal Lavoro (che quando finisce ti liquida anche il TFR). Se vai male a scuola la paghetta viene dimezzata.'),
          p("Figosita'.", 'Sale con vestiti, scooter truccato, telefonino, sigarette, palestra e discoteca. Serve per entrare nei locali e per piacere.'),
          p('Reputazione.', 'Sale uscendo con la Compagnia e gareggiando. Chi ne ha poca le prende, e non riesce a minacciare i prof.'),
          p('Profitto scolastico.', 'Studia, minaccia o corrompi i professori in Scuola. Sotto la sufficienza a giugno ti bocciano.'),
          p('Tipa / Tipo.', "Provaci quando hai abbastanza figosita'. Poi telefonale ed esci con lei, altrimenti ti molla."),
          p('Scooter.', 'Si compra dal concessionario, si trucca, si ripara e fa benzina. Senza scooter certe discoteche fuori porta non le raggiungi.'),
          p('Parole strane ?', 'Sizze, gibbotto, due di picche: in Help > Dizionario trovi cosa vogliono dire e come si direbbe oggi.'),
          p('Salvare.', 'La partita si salva da sola. Con File > Salva con nome puoi tenerne tre e portarle su un altro dispositivo.'),
        ),
        h('div', { class: 'mb-pulsanti' }, pulsanteOk(win)),
      );
    },
  });
}

/**
 * Dizionario generazionale: i termini del 1998 usati nel gioco, cosa volevano
 * dire e come si direbbe (piu' o meno) oggi.
 */
const DIZIONARIO: [termine: string, significato: string, oggi: string][] = [
  ['Tabbozzo / Tabbozza', 'Ragazzo o ragazza di periferia, vistoso e sbruffone: tuta, scooter truccato, compagnia sotto casa. Parola milanese.', 'maranza'],
  ['Zarro', 'Come tabbozzo. Altrove si diceva truzzo, tamarro, coatto.', 'maranza, tamarro'],
  ['Tipa / Tipo', 'La ragazza o il ragazzo con cui stai (o vorresti stare).', 'la tipa si dice ancora; se non state insieme, crush'],
  ["Figosita'", 'Quanto sei figo agli occhi degli altri: vestiti, scooter, telefonino.', 'rizz, aura, stile'],
  ['Figo / Figa', 'Bello, alla moda, che piace.', 'un bono, una bona; uno che spacca'],
  ['Cesso / Cessa', 'Persona brutta. Offensivo.', 'si dice ancora'],
  ['Compagnia', 'Il gruppo fisso di amici con cui esci, di solito in piazzetta o al bar.', 'il gruppo, la crew, i bro'],
  ['Reputazione', 'Quanto ti rispettano (e ti temono) gli altri tabbozzi.', 'rispetto, street cred'],
  ['Sizze', 'Sigarette.', 'paglie; oggi molti hanno la puff o la svapo'],
  ['Gibbotto', 'Giubbotto, storpiato apposta: il bomber o il piumino da tabbozzo.', 'il giubbino, il piumino'],
  ['Metallone', 'Metallaro: capelli lunghi, borchie, musica heavy metal. Nemico naturale del tabbozzo.', 'metallaro'],
  ['Due di picche', 'Il rifiuto quando ci provi con qualcuno.', 'palo; essere friendzonati o ghostati'],
  ['Provarci', 'Farsi avanti con qualcuno che ti piace.', 'provarci si dice ancora; flirtare'],
  ['Lampada', 'Lampada abbronzante: abbronzatura artificiale in palestra o dal solarium.', 'lampada, solarium'],
  ['Scooter truccato', 'Motorino modificato (marmitta, carburatore, filtro) per andare piu\' forte del consentito.', 'elaborato; oggi si trucca il monopattino o la e-bike'],
  ['Ingrippato', 'Motore bloccato per il troppo sforzo o la poca manutenzione.', 'grippato, fuso'],
  ['Telefonino', 'Il cellulare: nel 1998 serviva solo per telefonare e mandare SMS, ed era uno status symbol.', 'lo smartphone, il telefono'],
  ['GSM / Dual band', 'Le reti dei cellulari di allora. Un telefono "dual band" prendeva su due frequenze: era quello costoso.', 'un po\' come dire 4G e 5G'],
  ['Ricarica / Abbonamento', 'Credito prepagato da comprare dal tabaccaio, oppure canone mensile. Ogni telefonata costava.', 'oggi quasi tutti hanno minuti e giga inclusi'],
  ['Squillo / Telefonata', 'Chiamare la tipa a casa o sul cellulare era l\'unico modo di sentirla: niente chat.', 'scriverle su WhatsApp, mandare un vocale'],
  ['Paghetta', 'I soldi che i genitori ti danno ogni settimana.', 'paghetta; oggi spesso arriva sulla carta prepagata'],
  ['Lire', 'La moneta italiana fino al 2001. Nel gioco 1000 lire valgono mezzo euro (cambio reale: 1936,27 lire per 1 euro).', 'euro: si attivano da Special > Configuration'],
  ['Discoteca', 'Il sabato pomeriggio o sera: selezione all\'ingresso, e se non eri abbastanza figo restavi fuori.', 'il club, la serata'],
  ['Bar Tabacchi', 'Dove comprare sigarette e ricariche del telefonino.', 'il tabacchino'],
  ['Formattare', 'Cancellare tutto un dischetto per ricominciare: per questo la partita nuova si chiama "Format".', 'resettare, fare il reset'],
];

/** Help > Dizionario... */
export async function Dizionario(): Promise<void> {
  await apriFinestra({
    title: 'Dizionario 1998 → oggi',
    icon: icona('ZARROSIM'),
    build(win) {
      win.body.append(
        h('p', { class: 'testo' }, 'Le parole del gioco, per chi nel 1998 non era ancora nato:'),
        h(
          'dl',
          { class: 'guida dizionario' },
          ...DIZIONARIO.flatMap(([termine, significato, oggi]) => [
            h('dt', null, termine),
            h('dd', null, significato, h('br'), h('i', null, 'Oggi: '), oggi),
          ]),
        ),
        h('div', { class: 'mb-pulsanti' }, pulsanteOk(win)),
      );
    },
  });
}
