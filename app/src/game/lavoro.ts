/*
 * Tabboz Simulator, (C) 1997-2000 Andrea Bonomi, Emanuele Caccialanza,
 * Daniele Gazzarri — porting TypeScript, licenza GNU GPL v3 o successiva.
 * Versione 2026 (riscrittura TypeScript, interfaccia touch, web/iOS/Android, correzioni)
 * (C) 2026 Andrea Guglielmo — https://github.com/darkhim/tabboz
 *
 * File C di origine: lavoro.c
 * (31 Maggio 1999 - Conversione Tabbozzo -> Tabbozza)
 */
import { G, ao } from '../core/state';
import { random, MostraSoldi, bmp, icona, TabbozPlaySound } from '../core/util';
import {
  h,
  img,
  pulsante,
  campo,
  apriFinestra,
  MessageBox,
  pulsanteOk,
  MB_OK,
  MB_YESNO,
  MB_ICONHAND,
  MB_ICONQUESTION,
  MB_ICONINFORMATION,
  IDYES,
  IDNO,
  type Campo,
  type Finestra,
} from '../core/ui';
import { Evento } from './eventi';
import { liquidaTFR } from './tfr';

// numeroditta, impegno, stipendio, giorni_di_lavoro sono in G.

/** Assegnato a 0 prima del quiz e mai piu' letto, come nell'originale. */
export let punti_scheda = 0;

const Risposte1: boolean[] = [false, false, false];
const Risposte2: boolean[] = [false, false, false];
const Risposte3: boolean[] = [false, false, false];

// Numero di ditte
const NUM_DITTE = 8;

/** `speed` = 1: lavoro fuori porta (solo con lo scooter puoi arrivarci...). Mai letto dal C. */
export const LavoroMem: { speed: number; nome: string }[] = [
  { speed: 0, nome: '---' },
  { speed: 0, nome: 'Magneti Budelli' },
  { speed: 0, nome: 'Diamine' },
  { speed: 1, nome: 'Testmec' },
  { speed: 0, nome: 'Ti Impalo Bene Bene' },
  { speed: 1, nome: 'October' },
  { speed: 1, nome: "Arlond's" },
  { speed: 1, nome: "286 - Computer d' annata" }, // 14/01/2000
  { speed: 1, nome: 'Ricopio' }, // 14/01/2000
];

let scheda = 0; /* numero scheda del quiz ( 0 - 9 ) */
let accetto = 0;

// ---------------------------------------------------------------------------
// Dati dei dialoghi (risorse 200-209, 290-297, 390-397)
// ---------------------------------------------------------------------------

/** [id del controllo (101-109), testo] */
type Opzione = [number, string];

interface Domanda {
  testo: string;
  /** in ordine di lettura (alto->basso, sinistra->destra) del dialogo originale */
  opzioni: Opzione[];
}

interface SchedaQuiz {
  titolo: string;
  intro: string;
  numero: string;
  domande: [Domanda, Domanda, Domanda];
}

const FINITO = 'Clicca qui quando  hai finito di fare il test !';

/** Schede 200-209 (indice = scheda). */
const Quiz: SchedaQuiz[] = [
  {
    // 200
    titolo: 'Sei ancora disoccupato ? Ah!ah!ah!...',
    intro:
      "Sai , vorremmo assumerti subito ma , prima dovresti superare una piccola formalita' , questo semplice test attitudinale sara' uno scherzo per una mente sveglia come la tua !",
    numero: 'Scheda numero uno.',
    domande: [
      {
        testo: 'A.  Di che colore era il cavallo bianco di Napoleone ?',
        opzioni: [
          [101, 'Verde'],
          [102, 'Nero'],
          [103, 'Rosso'],
        ],
      },
      {
        testo:
          "B.  In un lavoro in cantiere il vostro compagno viene travolto da una decina di travi provenienti dall' alto , ne deducete che...",
        opzioni: [
          [104, 'Presto avrete bisogno di un nuovo compagno...'],
          [105, "Quel burlone del gruista avra' nuovamente fatto uno dei suoi scherzi."],
          [106, 'Dovete ammazzare subito il vostro compagno prima che soffra !'],
        ],
      },
      {
        testo: 'C.  Vi rendete conto di quello che state facendo ?',
        opzioni: [
          [107, 'Sì'],
          [108, 'No'],
          [109, 'Forse'],
        ],
      },
    ],
  },
  {
    // 201
    titolo: 'Test attitudinale mistero pubblica distruzione',
    intro:
      'Non sarai mica in difficoltà , non é da te riflettere su queste banalissime domande...\nauguri e buon lavoro (si fa per dire)',
    numero: 'Scheda numero due.',
    domande: [
      {
        testo:
          "A.  Quale é il lasso di tempo che intercorre tra l'arresto di un mafioso e la sua scarcerazione ?",
        opzioni: [
          [101, '10 nano secondi'],
          [103, '60 nano secondi'],
          [102, "-10 nano secondi (viene liberato prima dell'arresto effettivo)"],
        ],
      },
      {
        testo:
          'B. Quando i vostri genitori credono opportuno non elargire la paghetta settimanale, credete sia il caso di :',
        opzioni: [
          [104, 'Prendere esempio da Gaetano Bresci.'],
          [105, 'Non ho capito la domanda.'],
          [106, 'Noooooooo! come farò adesso a mantenere il cellulare ?'],
        ],
      },
      {
        testo: "C. E' vietato il sorpasso",
        opzioni: [
          [107, 'in prossimità di centrali nucleari sovietiche.'],
          [108, 'In tutte le strade percorse da camionisti infuriati e ubriachi.'],
          [109, 'Banchettando sul cruscotto con lupini e mascarpone.'],
        ],
      },
    ],
  },
  {
    // 202
    titolo: 'Questionario ...',
    intro:
      'Leggere attentamente le domande poi con la matita segnare\nla.....CATZ...!...porc !..AAaaaaahhhhhhhhhh !!!',
    numero: 'Scheda numero tre.',
    domande: [
      {
        testo:
          "A. Indovinate,stronzoni,cosa é quell'oggetto tondo con un buco in mezzo,dal quale escono strani odori ?",
        opzioni: [
          [101, "Parigi dall'alto."],
          [103, 'La mia faccia.'],
          [102, 'Una marmitta catalitica !'],
        ],
      },
      {
        testo:
          'B. Riteniamo che voi che leggete siete tutti dei disadattati e per di più senza lavoro... Ah dimenticavamo , anche un pò stronzi !',
        opzioni: [
          [104, 'Lo andate a dire al budello di vostra madre nel casino !'],
          [105, 'E io vi dico che siete degli sciocchini ! ...ECCO !'],
          [106, 'Andatevela a stroncare nel culo và !'],
        ],
      },
      {
        testo: 'C. Come ci si comporta per aumentare la produttività ?',
        opzioni: [
          [107, 'Una partita a poker con gli amici in ufficio.'],
          [108, 'Assenteismo.'],
          [109, 'Ogni tanto si soddisfa sessualmente il direttore.'],
        ],
      },
    ],
  },
  {
    // 203
    titolo: 'Nuovi quiz ministeriali',
    intro:
      "Tracciate una retta A B , partite poi i suddetti punti per disegnare la secante , l'angolo formatosi dovrà essere di 32 gradi\nse fallite significa che non siete buoni a un cazzo !",
    numero: 'Scheda numero quattro.',
    domande: [
      {
        testo: 'A. Quando si vuole preservare la democrazia bisogna :',
        opzioni: [
          [101, 'Sciogliere il parlamento.'],
          [103, 'Proclamarsi capo assoluto.'],
          [102, 'Fare aereoplanini con la costituzione.'],
        ],
      },
      {
        testo: "B. Viene prima l'uovo o la gallina ?",
        opzioni: [
          [104, "L'uovo, sicuramente !"],
          [105, "La gallina perché frutto di un' evoluzione !"],
          [106, 'Io'],
        ],
      },
      {
        testo: 'C. Quanto dista la nebulosa del granchio dalla stella del buco strappato ?',
        opzioni: [
          [107, 'Tanto,tanto,tanto,tanto,tanto,tanto lontana !'],
          [108, '1.254.643.342 anni luce.'],
          [109, "Tanti metri quante le volte che e' maiala !"],
        ],
      },
    ],
  },
  {
    // 204
    titolo: 'Pestasti lo sterco mezzo di strizzo',
    intro: "Non é male questa pastasciutta, però quest' altra volta ci si rimette il parmigiano eh ?!",
    numero: 'Scheda numero cinque.',
    domande: [
      {
        testo:
          'A. Allo stadio sei in curva sud, in mezzo alla bolgia vedi una bella figona che balla e si dimena a ritmo di samba...',
        opzioni: [
          [101, 'La fai a pezzi con un colpo di mortaio.'],
          [103, 'Bah, non sò ballare la samba.'],
          [102, 'Ti travesti da brasileiro e gli refili il tuo mango.'],
        ],
      },
      {
        testo: 'B. Che ruolo vorresti avere in una squadra di calcio ?',
        opzioni: [
          [104, "Attaccante,sono uno specialista nell'infilare le palle ovunque."],
          [105, 'Tutti ! Gliela faccio vedere io come si gioca a calcio.'],
          [106, 'Portiere, sono bravo a prendere le palle di tutti.'],
        ],
      },
      {
        testo: "C. L'inquinamento atmosferico prodotto dai veicoli con motore a scoppio",
        opzioni: [
          [107, "Dipende dall' isolamento del reattore nucleare."],
          [108, "Può essere incrementato dall' uso di camion senza marmitte."],
          [109, 'Dipende dal camionista.'],
        ],
      },
    ],
  },
  {
    // 205
    titolo: 'Quiz attitudinale per pirloni senza lavoro',
    intro:
      'Cortesemente , potrebbe compilare questo test di modo da comprovare la sua discutibile preparazione e mettere in condizioni noi della ditta a risparmiarci la sua orrenda puzza di zarro ?',
    numero: 'Scheda numero sei .',
    domande: [
      {
        testo:
          'A. Quando ritornate a casa e trovate la vostra nonna che vi guarda con uno sguardo terrorizzato',
        opzioni: [
          [101, 'La fai a pezzi con un colpo di fucile.'],
          [103, 'Uhm...povera nonna !'],
          [102, 'La fate a pezzi con una granata di mortaio .'],
        ],
      },
      {
        testo: "B. Cosa significa :\nLe calcul de la gran mére d' Ada ?",
        opzioni: [
          [104, 'Nel mezzo del cammin di nostra vita.'],
          [105, 'I calcoli della nonna di Ada .'],
          [106, 'Quei tegami delle vostre madri ?'],
        ],
      },
      {
        testo: 'C. Cosa può provocare una puzzetta in ufficio ?',
        opzioni: [
          [107, "Un' evaquazione immediata dello stabile."],
          [108, 'Dispersione del personale.'],
          [109, 'Disapprovazione da parte del personale.'],
        ],
      },
    ],
  },
  {
    // 206
    titolo: '._..  .._  .._--__.. ._.._-- .__:.-_:::... ---_:.:::..:.--._',
    intro:
      "Test attitudinale statale per portatori di handicap.\nQuesto test é esclusivamente adibito all' uso dei non vedenti.\nI mutilati di guerra sono sempre i benaccetti.",
    numero: 'Scheda numero sette.',
    domande: [
      {
        testo: 'A. - _.-__..   ._  _.._..  ._._._.  .._..  _..._._...._  -',
        opzioni: [
          [101, 'Ma state scherzando ?'],
          [103, 'Sono un mutilato di guerra !'],
          [102, 'Non conosco il braille , non sono cieco.'],
        ],
      },
      {
        testo:
          'B. Come forse avrete capito ci siamo presi gioco di lei... Come reagite davanti un simile sopruso ?',
        opzioni: [
          [104, 'Male , molto male !'],
          [105, 'Ora vi faccio a pezzi con una motosega !'],
          [106, 'I dipendenti devono essere sempre sottomessi.'],
        ],
      },
      {
        testo: 'C. Da quanti e quali atomi é composta la molecola della benzina ?',
        opzioni: [
          [107, '2 atomi di potassio e mezzo.'],
          [108, '12 atomi di idrogeno e 24 di carbonio.'],
          [109, '8 atomi di idrogeno e 3 di potassio.'],
        ],
      },
    ],
  },
  {
    // 207
    titolo: 'Provaci sarai fortunato',
    intro:
      'Con questo test verificheremo la tempra di ogni aspirante operaio per vedere la sua validità e la sua devozione al lavoro nonche alla sua tenuta di strada...',
    numero: 'Scheda numero otto.',
    domande: [
      {
        testo:
          'A. Come forse avete capito dalla didascalia sul fronte del documento crediamo opportuno domandarvi se possedete una Fìat Tempra.',
        opzioni: [
          [101, 'Purltroppo No!'],
          [103, 'Ehm...Um...err..certamente !'],
          [102, 'No , ma se mi assumete potrò comprarla !'],
        ],
      },
      {
        testo: 'B. Vi é stato facile trovare altri lavori ?',
        opzioni: [
          [104, 'Come rubare una mazza ferrata a un bambino !'],
          [105, "Come bere un bicchier d'acqua (e veleno) !"],
          [106, 'Si , si , si , si , si !'],
        ],
      },
      {
        testo: 'C. Vi trovate in una strada buia e desolata...',
        opzioni: [
          [107, 'Speriamo non mi rubino il portafogli !'],
          [108, 'La persona che trovo la faccio a pezzi !'],
          [109, 'Devo tornare a casa , domani devo andare al lavoro.'],
        ],
      },
    ],
  },
  {
    // 208
    titolo: 'Test lavorativo per disoccupati',
    intro: 'I nuovi\nQUIZ MINISTERIALI\nIn vigore dal 15 settembre 1997',
    numero: 'Scheda numero nove.',
    domande: [
      {
        testo: "A. Come si può trasmettere l' A.I.D.S. ?",
        opzioni: [
          [101, 'In TV.'],
          [103, 'Sulla Panda?'],
          [102, 'Sulla Panda.'],
        ],
      },
      {
        testo: 'B. Il mod. 740 si compila seguendo...',
        opzioni: [
          [104, 'Ordine e disciplina !'],
          [105, "Una vecchietta brandendo un'ascia !"],
          [106, 'Le leggi n°345 cod.2 comma 3 paragrafo 7° '],
        ],
      },
      {
        testo: 'C. Come si provoca una combustione in camera stagna ?',
        opzioni: [
          [107, 'A forza di rutti abominevoli.'],
          [108, 'Con un pacchetto di fiammiferi.'],
          [109, 'Con un pacchetto di dinamite ed armi assortite.'],
        ],
      },
    ],
  },
  {
    // 209
    titolo: 'Test attitudinale',
    intro:
      'Dal paterno terrazzo donde lucean le stelle illuminar con luci rubelle\nci viene ora la rima in -azzo\ne si é sciupata tutta la  poesia .',
    numero: 'Scheda numero dieci.',
    domande: [
      {
        testo:
          'A. Quando si esegue una colata di titanio ad elevata temperatura normalmente accade che',
        opzioni: [
          [101, 'Si verifichino bolle nella colata.'],
          [103, 'Volino le bestemie.'],
          [102, 'Si rompe il catino rovesciando il titanio liquido sui lavoratori.'],
        ],
      },
      {
        testo: 'B. Solitamente in gergo lavorativo si usa dire',
        opzioni: [
          [104, 'Bestemie varie'],
          [105, 'Governo ladro'],
          [106, 'Che voglia di lavorare che ho !'],
        ],
      },
      {
        testo: 'C. Con il sistema anti infortunistico sul lavoro...',
        opzioni: [
          [107, 'Tutti gli operai possono lavorare tranquilli'],
          [108, 'Tutti gli operai crepano ugualmente per gli incidenti'],
          [109, 'Tutti gli operai bestemmiano durante il lavoro.'],
        ],
      },
    ],
  },
];

interface SchedaDitta {
  titolo: string;
  bitmap: number;
  /** righe di intestazione (nome, fatturato, sede) */
  righe: string[];
  /** paragrafi descrittivi */
  descrizione: string[];
  centrata?: boolean;
}

/** Schede informative 290-297 (indice = id - 290). */
const Ditte: SchedaDitta[] = [
  {
    titolo: 'Magenti Budelli',
    bitmap: 1290,
    righe: ['Magenti Budelli', 'FATTURATO: 1,500 MILIARDI DI LIRE', 'Sede: Sesto San Giovanni'],
    descrizione: [
      'INDUSTRIA PESANTE: La Magneti Budelli produce su richiesta oggetti metallici, tra cui:',
      'Magneti, dadi, bulloni, ferodi, turbine, aerei, patatine, attrezi da lavoro, parti meccaniche, missili, cannoni, dadi per il brodo, viti, chiavi, brugole, lime, carri armati, montacarichi, muletti, etc...',
    ],
  },
  {
    titolo: 'Acciaierie Diamine',
    bitmap: 1291,
    righe: ['Acciaierie Diamine', 'FATTURATO: Sconosciuto', 'Sede: Sconosciuta'],
    descrizione: [
      'ACCIAIERIE E FERIERE: Produzione su vasta scala di:',
      'Tubi saldati, tondini, lamiere, trafilati, laminati, banda stagnata.',
    ],
  },
  {
    titolo: 'TESTMEC',
    bitmap: 1292,
    righe: ['TESTMEC', 'FATTURATO: Sconosciuto', 'Sede: Livorno, Italia'],
    descrizione: [
      "MACCHINE DA LAVORO: Tra i prodotti piu' conosciuti della TESTMEC ci sono:",
      'Motoseghe, motoseghe cingolate, muletti, schiaccia sassi, camion da cava, martelli pneumatici, lance termiche, armature, scavatrici, profilattici, hard disk.',
    ],
  },
  {
    titolo: 'T.I.B.B.',
    bitmap: 1293,
    righe: ['T.I.B.B.', 'FATTURATO: 27.600  MILIARDI DI LIRE'],
    descrizione: [
      'MATERIALE ROTABILE O MOBILE:  Produzione materiali pesanti od ad alta tecnologia:',
      'Treni, locomotori, pezzi per mezzi pesanti, motori per navi, turbine, reattori nucleari, centrali idroelettriche, motori a curvatura per navi stellari, mezzi cingolati.',
    ],
  },
  {
    titolo: 'October',
    bitmap: 1294,
    righe: ['October Heavy Industries', 'FATTURATO: 161.500 MILIARDI DI LIRE', 'Sede: Mosca, Russia'],
    descrizione: [
      "ENERGIA NUCLEARE: l' October Heavy Industries fornisce i seguenti servizi per l'industria nucleare:",
      'Servizi di costruzione, equipaggiamento per il trattamento del combustibile, nocciolo dei reattori nucleari, fornitura di plutonio, inceneritori di rifiuti radioattivi, riprocessamento e trattamento delle acque.',
    ],
  },
  {
    titolo: "Arlond's",
    bitmap: 1295,
    righe: ["Arlond's Food Company", 'FATTURATO: 36.530  MILIARDI DI LIRE', 'Sede: Vevey, Svizzera'],
    descrizione: [
      "ALIMENTARI: l' Arlond's Food Company  distribuisce i seguenti prodotti:",
      "Smorties(Dolci), Galac(Dolci), Toffe(Dolci), Vismaro(Salumi), Ethoprop(Pesticida), Scasso(Olio), Mera(Acqua), Sant' Ansemo(Acqua), Mare Fresko(Surgelati), Surgelami(Surgelati, DBCP(Vermicida), Maggio(Dadi), Rodo(Freni a disco)",
    ],
  },
  {
    titolo: "286 - Computer d' annata",
    bitmap: 1296,
    righe: [
      "286 - Computer d' annata Sm.dgl.Strnz.",
      'FATTURATO: 1.530  MILIARDI DI NOCCIOLINE.',
      'Sede: Venegono Superiore',
    ],
    descrizione: [
      "Ecco finalmente l'unica discarica abusiva dove potrete buttare tutti i vostri rottami informatici e riaquistarli al doppio del prezzo...",
    ],
    centrata: true,
  },
  {
    titolo: 'Ricopio',
    bitmap: 1297,
    righe: ['RICOPIO', 'FATTURATO: Sconosciuto', 'Sede: Tokio,Japan'],
    descrizione: [
      "La RICOPIO, e' la prima azienda al mondo che vanta innumerevoli copie illegali di libri, CD, cassette, persone, oggetti, progetti, brevetti, ecc...",
    ],
  },
];

interface Annuncio {
  bitmap: number;
  testo: string;
  si: string; // pulsante IDOK
  no: string; // pulsante IDCANCEL
  sede?: string;
  /** il dialogo originale ha la X nella barra del titolo (solo il 396) */
  chiudibile?: boolean;
}

const TITOLO_ANNUNCI = 'Annunci - Offro Lavoro';

/** Annunci 390-397 (indice = id - 390). */
const Annunci: Annuncio[] = [
  {
    bitmap: 1290,
    testo:
      "Si desidera incontrare giovani, eta' massima 30 anni, con una precedente esperienza nel settore, conoscenza della lingua inglese e dimestichezza nell' uso del PC. Trattamenti economici commisurati alle effettive capacita'.",
    si: 'Mi presento !',
    no: 'Lascio perdere...',
    sede: 'Sede: Sesto San Giovanni',
  },
  {
    bitmap: 1291,
    testo:
      'Cercasi n.6 addetti alla manutenzione delle apparecchiature, n 4. ballerine di danza classica con esperienza decennale, n.20 operai non specializzati da sfruttare e retribuire male, n.1 figli di puttana per quadri dirigenziali.',
    si: 'Potrei provare...',
    no: 'Non ho molta voglia di lavorare...',
  },
  {
    bitmap: 1292,
    testo:
      "Azienda leader nella produzione di motoseghe, cerca giovani di eta' non superiore ad anni n. 22, fini, educati e di gradevole aspetto per la vendita porta a porta di motoseghe cingolate da cava e da cantiere.",
    si: 'Basta fare il disokkupato !',
    no: "Lavoro??? Sto' cercando di smettere...",
    sede: 'Sede: Livorno, Italia',
  },
  {
    bitmap: 1293,
    testo:
      "TIBB cerca: 10 Apprendisti, 1 Tecnico specializzato riparazione materiale rotabile disponibili trasferte settimanali; inglese o tedesco saranno requisiti preferenziali. 4 collaboratori/collaboaratrici eta' massima anni 30, esperti in vendita, automuniti.",
    si: 'Voglio trovare un posto !',
    no: 'Che palle lavorare...',
  },
  {
    bitmap: 1294,
    testo:
      "L' October Heavy Industries cerca personale NON SPECIALIZZATO per la pulitura di noccioli dei reattori nucleari e per lo smaltimento dei rifiuti radioattivi. NON E' RICHIESTO ALCUN TITOLO DI STUDIO.",
    si: 'Sembra interessante...',
    no: 'Troppo faticoso !',
  },
  {
    bitmap: 1295,
    testo:
      "Cerchiamo giovani dinamici e fantasiosi da inserire nella nostra catena di produzione dei pesticidi, un ramo emergente e gratificante che offre interessanti possibilita' di guadagno.",
    si: 'Figata !',
    no: 'Torno a casa a dormire...',
    sede: 'Sede: Vevey, Svizzera',
  },
  {
    bitmap: 1296,
    testo:
      "Ecco finalmente l'unica discarica abusiva dove potrete buttare tutti i vostri rottami informatici e riaquistarli al doppio del prezzo... Cercasi personale defic..ehm con una graaande passione per l'informatica, bella o brutta presenza, perfetta padronanza del sistema ZX Spectrum, CPM, MS-DOS ver 1.0 o inferiore, padronanza della lingua di mucca, cerchiamo giovani elastici, vitali, stronzi , scazzati basta che non siano tabbozzi....",
    si: "Tabbozzo?? Cos'e'???",
    no: "Ma io sono un po' tabboz...",
    chiudibile: true,
  },
  {
    bitmap: 1297,
    testo:
      "La RICOPIO, e' la prima azienda al mondo che vanta innumerevoli copie illegali di libri, CD, cassette, persone, oggetti, progetti, brevetti, ecc... Cercasi personale disinvolto, di piccola presenza, da assumersi come copertura.",
    si: 'Potrei provare...',
    no: 'Piccola presenza ?? No, grazie !',
  },
];

/** Pulsanti del dialogo 210: [id del controllo, etichetta], dall'alto in basso. */
const VociElenco: [number, string][] = [
  [101, 'Acciaierie Diamine'],
  [105, "Arond's"],
  [106, "286 - Computer d' annata"],
  [100, 'Magneti Budelli'],
  [104, 'October'],
  [107, 'Ricopio'],
  [102, 'Testmec'],
  [103, 'T.I.B.B.'],
];

/********************************************************************/
/* Lavoro...                                                        */
/********************************************************************/

export async function GiornoDiLavoro(s: string): Promise<boolean> {
  if (G.numeroditta < 1) {
    await MessageBox(`Forse non ti ricordi che sei disokkupat${ao()}...`, s, MB_OK | MB_ICONINFORMATION);
    return true;
  }

  if (G.x_vacanza === 2) {
    await MessageBox(
      `Arrivat${ao()} davanti ai cancelli della ditta li trovi inrimediabilmente chiusi...`,
      s,
      MB_OK | MB_ICONINFORMATION,
    );
    return true;
  }

  return false;
}

/** Campi del dialogo Lavoro aggiornati da AggiornaLavoro (controlli 104-107). */
interface CampiLavoro {
  ditta: HTMLElement; // 105
  stipendio: Campo; // 106
  tfr: Campo; // versione 2026
  impegno: Campo; // 107
  soldi: Campo; // 104
}

export async function Lavoro(): Promise<void> {
  await apriFinestra({
    title: 'Lavoro',
    icon: icona('ZLAVORO2'),
    build(win) {
      let Rcheck = 0;
      // (Lcheck dell'originale viene azzerato ma mai usato)

      const campi: CampiLavoro = {
        ditta: h('div', { class: 'incasso grassetto', style: 'min-height: 24px; text-align: right' }),
        impegno: campo('Impegno:'),
        soldi: campo('Soldi:'),
        stipendio: campo('Stipendio:'),
        tfr: campo('TFR maturato:'),
      };
      const aggiorna = (): void => AggiornaLavoro(campi);

      const cerca = async (): Promise<void> => {
        // Cerca Lavoro ------------------------------------------------------
        if (G.x_vacanza === 2) {
          await MessageBox(
            `Arrivat${ao()} davanti ai cancelli della ditta li trovi inrimediabilmente chiusi...`,
            'Cerca Lavoro',
            MB_OK | MB_ICONINFORMATION,
          );
          return;
        }

        if (G.numeroditta > 0) {
          await MessageBox(
            "Forse non ti ricordi che hai gia' un lavoro...",
            'Cerca Lavoro',
            MB_OK | MB_ICONINFORMATION,
          );
          return;
        }

        Rcheck = 0; /* Check per il numero di risposte */

        const n_ditta = random(NUM_DITTE) + 1;

        await CercaLavoro(389 + n_ditta);

        if (accetto === IDNO) {
          // Viva la finezza...
          await MessageBox('Allora sparisci...', 'Cerca Lavoro', MB_OK | MB_ICONINFORMATION);
          return;
        }

        scheda = random(9);
        punti_scheda = 0;

        await CercaLavoro(200 + scheda);

        /* Facciamo finta che la scheda venga effettivamente tenuta in considerazione...            */
        /* forse in un futuro verranno controllate le risposte, ma per ora non servono a nulla.     */

        /* 24 Maggio 1998 - v0.6.94 */
        /* Le risposte cominciano a venire controllate.... */
        for (let i = 0; i < 3; i++) if (Risposte1[i]) Rcheck += 1;
        for (let i = 0; i < 3; i++) if (Risposte2[i]) Rcheck += 10;
        for (let i = 0; i < 3; i++) if (Risposte3[i]) Rcheck += 100;

        if (Rcheck !== 111) {
          if (G.sesso === 'M')
            await MessageBox(
              "Mi spieghi perche' dovremmo assumere qualcuno che non e' neanche in grado di mettere delle crocette su un foglio ???",
              "Sei un po' stupido...",
              MB_OK | MB_ICONQUESTION,
            );
          else
            await MessageBox(
              "Signorina,mi spieghi perche' dovremmo assumere qualcuno che non e' neanche in grado di mettere delle crocette su un foglio ???",
              "Sei un po' stupida...",
              MB_OK | MB_ICONQUESTION,
            );
          aggiorna();
          return;
        }

        if (G.Reputazione + G.Fortuna + random(80) > random(200)) {
          G.impegno = 10 + random(20);
          G.giorni_di_lavoro = 1;
          G.stipendio = 1000 + random(10) * 100;
          G.numeroditta = n_ditta;

          const tmp =
            G.sesso === 'M'
              ? `SEI STATO ASSUNTO ! Ora sei un felice dipendente della ${LavoroMem[n_ditta].nome} !`
              : `SEI STATO ASSUNTA ! Ora sei una felice dipendente della ${LavoroMem[n_ditta].nome} !`;

          await MessageBox(tmp, 'Hai trovato lavoro !', MB_OK | MB_ICONINFORMATION);
        } else {
          if (G.sesso === 'M')
            await MessageBox(
              'Mi dispiace ragazzo, ma non sei riuscito a superare il test... Ora puoi anche portare la tua brutta faccia fuori dal mio ufficio, prima che ti faccia buttare fuori a calci... Grazie e arrivederci...',
              'Cerca Lavoro',
              MB_OK | MB_ICONINFORMATION,
            );
          else
            await MessageBox(
              "Mi dispiace signorina, ma non e' riuscito a superare il test... Se ne vada immediatamente, grazie...",
              'Cerca Lavoro',
              MB_OK | MB_ICONINFORMATION,
            );

          if (G.Reputazione > 10) G.Reputazione -= 2;
        }

        await Evento();
        aggiorna();
      };

      const licenziati = async (): Promise<void> => {
        /* Licenziati -------------------------------------------------------- */
        if (await GiornoDiLavoro('Licenziati')) return;

        accetto = await MessageBox(
          `Sei proprio sicur${ao()} di voler dare le dimissioni dalla ${LavoroMem[G.numeroditta].nome} ?`,
          'Licenziati',
          MB_YESNO | MB_ICONQUESTION,
        );

        if (accetto === IDYES) {
          await liquidaTFR(); // Versione 2026
          G.numeroditta = 0;
          G.impegno = 0;
          G.giorni_di_lavoro = 0;
          G.stipendio = 0;
          await Evento();
        }
        aggiorna();
      };

      const aumento = async (): Promise<void> => {
        /* Chiedi aumento salario -------------------------------------------- */
        if (await GiornoDiLavoro('Chiedi aumento salario')) return;

        if (G.impegno > 90) {
          if (30 + G.Fortuna > 30 + random(50)) {
            await MessageBox(
              "Forse per questa volta potremmo darti qualcosina in piu'...",
              'Chiedi aumento salario',
              MB_OK | MB_ICONINFORMATION,
            );
            G.stipendio += (random(1) + 1) * 100;
            G.impegno -= 30;
            await Evento();
          } else {
            if (G.sesso === 'M')
              await MessageBox('Vedi di scordartelo,bastardo...', 'Chiedi aumento salario', MB_OK | MB_ICONHAND);
            else
              await MessageBox('Vedi di scordartelo,stronzetta...', 'Chiedi aumento salario', MB_OK | MB_ICONHAND);

            G.impegno -= 20;
            await Evento();
          }
        } else {
          await MessageBox('Che cosa vorresti ??? SCORDATELO !!!!', 'Chiedi aumento salario', MB_OK | MB_ICONHAND);
        }

        aggiorna();
      };

      const leccaculo = async (): Promise<void> => {
        /* Fai il leccaculo -------------------------------------------------- */
        if (G.sesso === 'M') {
          if (await GiornoDiLavoro('Fai il leccaculo')) return;
        } else {
          if (await GiornoDiLavoro('Fai la leccaculo')) return;
        }

        TabbozPlaySound(503);

        if (G.Reputazione > 20) /* Facendo il leccaculo perdi reputazione e fama... */ G.Reputazione -= 1;
        if (G.impegno < 99) G.impegno++;

        const i = random(G.Fortuna + 3);
        if (i === 0) await Evento();

        aggiorna();
      };

      const informazioni = async (): Promise<void> => {
        /* Elenco ditte ------------------------------------------------------ */
        if (G.numeroditta === 0) {
          await ElencoDitte();
        } else {
          await CercaLavoro(G.numeroditta + 289);
        }
      };

      const sciopera = async (): Promise<void> => {
        /* Sciopera ---------------------------------------------------------- */
        if (await GiornoDiLavoro('Sciopera')) return;

        TabbozPlaySound(502);
        if (G.Reputazione < 85) G.Reputazione += 10;

        if (G.impegno > 19) G.impegno -= 15;

        const i = random(G.Fortuna + 3);
        if (i === 0) await Evento();

        await Evento();
        aggiorna();
      };

      const lavora = async (): Promise<void> => {
        /* Lavora ------------------------------------------------------------ */
        if (await GiornoDiLavoro('Lavora')) return;
        if (G.impegno < 85) G.impegno++;

        TabbozPlaySound(501);
        await Evento();
        aggiorna();
      };

      win.body.append(
        h(
          'div',
          { class: 'col' },
          h('img', { src: bmp(1254), alt: '', class: 'testata' }),
          h(
            'div',
            { class: 'azioni due' },
            pulsante('Cerca lavoro', cerca), // 110
            pulsante('Licenziati', licenziati), // 111
            pulsante('Informazioni', informazioni), // 114
            pulsante('Lavora', lavora), // 116
            pulsante(G.sesso === 'M' ? 'Fai il leccaculo' : 'Fai la leccaculo', leccaculo), // 113
            pulsante('Chiedi aumento salario', aumento), // 112
            pulsante('Sciopera', sciopera), // 115
          ),
          h(
            'div',
            { class: 'incasso col' },
            h('div', { class: 'row' }, img(icona('ZLAVORO2')), h('div', { class: 'grow' }, campi.ditta)),
            campi.impegno.el,
            campi.soldi.el,
            campi.stipendio.el,
            campi.tfr.el,
          ),
          pulsanteOk(win),
        ),
      );

      aggiorna();
    },
  });
}

/* Cerca Lavoro ------------------------------------------------------------------------------- */

/**
 * DLGPROC condivisa dai dialoghi 200-209 (quiz), 290-297 (schede ditta) e
 * 390-397 (annunci). `id` e' il numero di risorsa passato a DialogBox().
 */
export async function CercaLavoro(id: number): Promise<void> {
  // WM_INITDIALOG
  for (let i = 0; i < 3; i++) /* Azzera le risposte... */ Risposte1[i] = false;
  for (let i = 0; i < 3; i++) Risposte2[i] = false;
  for (let i = 0; i < 3; i++) Risposte3[i] = false;

  const ok = (win: Finestra<void>): void => {
    win.close();
    accetto = IDYES;
  };
  const annulla = (win: Finestra<void>): void => {
    win.close();
    accetto = IDNO;
  };

  if (id >= 390) {
    const a = Annunci[id - 390];
    if (!a) return;
    await apriFinestra({
      title: TITOLO_ANNUNCI,
      closable: a.chiudibile === true,
      onCloseRequest: annulla,
      build(win) {
        win.body.append(
          h(
            'div',
            { class: 'col' },
            img(bmp(a.bitmap)),
            h('p', { class: 'testo', style: 'text-align: center' }, a.testo),
            pulsante(a.si, () => ok(win), 'default'),
            pulsante(a.no, () => annulla(win)),
            a.sede ? h('p', { class: 'testo' }, a.sede) : null,
          ),
        );
      },
    });
    return;
  }

  if (id >= 290) {
    const d = Ditte[id - 290];
    if (!d) return;
    await apriFinestra({
      title: d.titolo,
      onCloseRequest: annulla,
      build(win) {
        win.body.append(
          h(
            'div',
            { class: 'col' },
            img(bmp(d.bitmap)),
            h(
              'div',
              { class: 'col' },
              d.righe.map((r) => h('p', { class: 'testo' }, r)),
            ),
            h(
              'div',
              { class: 'incasso col' },
              d.descrizione.map((r) =>
                h('p', { class: 'testo', style: d.centrata ? 'text-align: center' : undefined }, r),
              ),
            ),
            pulsante('OK', () => ok(win), 'default'),
          ),
        );
      },
    });
    return;
  }

  const q = Quiz[id - 200];
  if (!q) return;
  await apriFinestra({
    title: q.titolo,
    closable: false,
    class: 'larga',
    build(win) {
      const casella = ([ctl, testo]: Opzione): HTMLElement => {
        const idEl = `lavoro-quiz-${id}-${ctl}`;
        const input = h('input', { type: 'checkbox', id: idEl });
        input.addEventListener('change', () => {
          // case 101..109 di WM_COMMAND
          if (ctl <= 103) Risposte1[ctl - 101] = !Risposte1[ctl - 101];
          else if (ctl <= 106) Risposte2[ctl - 104] = !Risposte2[ctl - 104];
          else Risposte3[ctl - 107] = !Risposte3[ctl - 107];
        });
        return h('div', { class: 'field-row' }, input, h('label', { htmlFor: idEl }, testo));
      };

      win.body.append(
        h(
          'div',
          { class: 'col' },
          h('p', { class: 'testo grassetto', style: 'text-align: center' }, q.intro),
          h('p', { class: 'testo' }, q.numero),
          q.domande.map((d) =>
            h('fieldset', null, h('p', { class: 'testo grassetto' }, d.testo), d.opzioni.map(casella)),
          ),
          pulsante(FINITO, () => ok(win), 'default'),
        ),
      );
    },
  });
}

function AggiornaLavoro(c: CampiLavoro): void {
  if (G.numeroditta < 1) {
    // Nessun lavoro
    // Versione 2026: l'originale lasciava tutto vuoto; ora si capisce che non lavori.
    c.ditta.textContent = `Disoccupat${ao()}`; // Ditta
    c.stipendio.set('-'); // Stipendio
    c.impegno.set('-'); // Impegno
    c.tfr.set('-');
  } else {
    c.ditta.textContent = LavoroMem[G.numeroditta].nome; // Ditta
    c.stipendio.set(MostraSoldi(G.stipendio)); // Stipendio
    c.impegno.set(`${G.impegno}/100`); // Impegno
    c.tfr.set(MostraSoldi(G.tfr));
  }
  c.soldi.set(MostraSoldi(G.Soldi));
}

export async function ElencoDitte(): Promise<void> {
  await apriFinestra({
    title: 'Elenco aziende e multinazionali',
    icon: icona('ZLAVORO2'),
    build(win) {
      win.body.append(
        h(
          'div',
          { class: 'col' },
          img(bmp(1289)),
          h(
            'div',
            { class: 'azioni' },
            // Informazioni su ogni ditta
            VociElenco.map(([ctl, nome]) => pulsante(nome, () => CercaLavoro(ctl + 190))),
          ),
          h(
            'div',
            { class: 'incasso row' },
            img(icona('ZLAVORO2')),
            h('p', { class: 'testo grow' }, 'Cliccare sul nome desiderato per avere maggiori informazioni.'),
          ),
          pulsanteOk(win),
        ),
      );
    },
  });
}
