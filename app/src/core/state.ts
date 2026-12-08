/*
 * Tabboz Simulator
 * (C) Copyright 1997-2000 by Andrea Bonomi, Emanuele Caccialanza, Daniele Gazzarri
 * Porting TypeScript. Licenza GNU GPL v3 o successiva (vedi LICENSE).
 * Versione 2026 (riscrittura TypeScript, interfaccia touch, web/iOS/Android, correzioni)
 * (C) 2026 Andrea Guglielmo — https://github.com/darkhim/tabboz
 *
 * Stato globale del gioco. I nomi dei campi sono quelli delle variabili
 * globali del sorgente C originale, per rendere il porting verificabile.
 */

export interface Scooter {
  speed: number; // velocita'
  marmitta: number; // (+0, +7, +12, +15)
  carburatore: number; // (0 - 4)
  cc: number; // cilindrata (0 - 4)
  filtro: number; // filtro dell'aria
  prezzo: number; // costo dello scooter (modifiche incluse)
  attivita: number; // indice in n_attivita
  stato: number; // quanto e' intero (percentuale); -1 nessuno scooter
  nome: string;
  fama: number; // figosita' scooter
}

export interface Cellulare {
  dual: number; // dual band ?
  fama: number;
  stato: number; // percentuale; -1 nessun telefono
  prezzo: number;
  nome: string;
}

export interface Abbonamento {
  abbonamento: number; // 0 = ricarica, 1 = abbonamento
  dualonly: number;
  creditorest: number; // credito restante; -1 nessun abbonamento
  fama: number;
  prezzo: number;
  nome: string;
}

export interface GameState {
  Attesa: number;
  Fama: number;
  Reputazione: number;
  Studio: number;
  Soldi: number;
  Paghetta: number;
  Nome: string;
  Cognome: string;
  Nometipa: string;
  City: string;
  Residenza: string;
  Street: string;
  FigTipa: number;
  Rapporti: number;
  Stato: number;
  DDP: number;
  Fortuna: number;
  sizze: number;
  Tempo_trascorso_dal_pestaggio: number;
  current_testa: number;
  current_gibbotto: number;
  current_pantaloni: number;
  current_scarpe: number;
  current_tipa: number;
  comp_giorno: number;
  comp_mese: number;
  /** voti[1..9] = MaterieMem[i].xxx nel sorgente originale */
  voti: number[];
  // tempo
  x_giorno: number;
  x_mese: number;
  x_giornoset: number;
  x_anno_bisesto: number;
  x_vacanza: number;
  scad_pal_giorno: number;
  scad_pal_mese: number;
  // lavoro
  numeroditta: number;
  impegno: number;
  giorni_di_lavoro: number;
  stipendio: number;
  // scooter
  ScooterData: Scooter;
  benzina: number;
  antifurto: number;
  // telefonino
  CellularData: Cellulare;
  AbbonamentData: Abbonamento;
  // configurazione
  euro: number;
  sesso: 'M' | 'F';
  STARTcmdShow: number;
  timer_active: number;
  sound_active: number;
  // --- Versione 2026: preferenze e statistiche (non esistevano nell'originale) ---
  /** volume degli effetti, 0-100 */
  volume: number;
  /** 1 = testo ingrandito */
  testo_grande: number;
  /** giorni passati dall'inizio della partita */
  /** TFR maturato nel lavoro attuale (versione 2026). */
  tfr: number;
  giorni_giocati: number;
  max_soldi: number;
  max_fama: number;
  max_reputazione: number;
  max_studio: number;
  /** traguardi raggiunti, un bit ciascuno (vedi game/bilancio.ts) */
  traguardi: number;
}

export const ATTESAMAX = 5;

export const NESSUNO_SCOOTER: Scooter = {
  speed: 0, marmitta: 0, carburatore: 0, cc: 0, filtro: 0, prezzo: 0, attivita: 0, stato: -1,
  nome: 'Nessuno scooter', fama: 0,
};

export function statoIniziale(): GameState {
  return {
    Attesa: ATTESAMAX,
    Fama: 0, Reputazione: 0, Studio: 0, Soldi: 10, Paghetta: 30,
    Nome: 'Tizio', Cognome: 'Caio', Nometipa: '',
    City: '', Residenza: 'Milano', Street: '',
    FigTipa: 0, Rapporti: 0, Stato: 100, DDP: 0, Fortuna: 0, sizze: 0,
    Tempo_trascorso_dal_pestaggio: 0,
    current_testa: 0, current_gibbotto: 0, current_pantaloni: 0, current_scarpe: 0, current_tipa: 0,
    comp_giorno: 1, comp_mese: 1,
    voti: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    x_giorno: 30, x_mese: 9, x_giornoset: 1, x_anno_bisesto: 0, x_vacanza: 0,
    scad_pal_giorno: 0, scad_pal_mese: 0,
    numeroditta: 0, impegno: 0, giorni_di_lavoro: 0, stipendio: 0,
    ScooterData: { ...NESSUNO_SCOOTER },
    benzina: 0, antifurto: 0,
    CellularData: { dual: 0, fama: 0, stato: -1, prezzo: 0, nome: '' },
    AbbonamentData: { abbonamento: 0, dualonly: 0, creditorest: -1, fama: 0, prezzo: 0, nome: '' },
    euro: 0, sesso: 'M', STARTcmdShow: 1, timer_active: 1, sound_active: 1,
    volume: 100, testo_grande: 0,
    tfr: 0,
    giorni_giocati: 0, max_soldi: 0, max_fama: 0, max_reputazione: 0, max_studio: 0, traguardi: 0,
  };
}

/** Stato corrente. E' un singolo oggetto mutabile: i moduli scrivono `G.Soldi -= 5`. */
export const G: GameState = statoIniziale();

/** Flag di ridisegno usati dal sorgente originale (non salvati). */
export const flags = { TabbozRedraw: 1, ScuolaRedraw: 0, showscooter: 0 };

/** 'o' per il tabbozzo, 'a' per la tabbozza (variabile `ao` originale). */
export function ao(): string {
  return G.sesso === 'M' ? 'o' : 'a';
}

/** "un" / "una" (variabile `un_una` originale). */
export function un_una(): string {
  return G.sesso === 'M' ? 'un' : 'una';
}

// ---------------------------------------------------------------------------
// Salvataggio (sostituisce il registro di Windows del gioco originale)
// ---------------------------------------------------------------------------

const CHIAVE = 'tabboz.save.v1';

function archivio(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Salva lo stato. Ritorna false se il dispositivo rifiuta la scrittura (es. spazio esaurito). */
export function SalvaTutto(): boolean {
  try {
    archivio()?.setItem(CHIAVE, JSON.stringify(G));
    return true;
  } catch (e) {
    console.warn('Tabboz: salvataggio non riuscito', e);
    return false;
  }
}

/** Carica il salvataggio. Ritorna false se non esiste (prima esecuzione). */
export function CaricaTutto(): boolean {
  const raw = archivio()?.getItem(CHIAVE);
  if (!raw) return false;
  try {
    applicaSalvataggio(JSON.parse(raw));
    return true;
  } catch {
    return false;
  }
}

/**
 * Copia da `dati` solo i campi previsti e del tipo giusto: un salvataggio puo'
 * arrivare da un file esterno (importazione), quindi non ci si fida del contenuto.
 */
function sanifica<T extends object>(base: T, dati: unknown): T {
  const out = { ...base } as Record<string, unknown>;
  if (typeof dati !== 'object' || dati === null) return out as T;
  const d = dati as Record<string, unknown>;
  for (const [k, v0] of Object.entries(base)) {
    const v = d[k];
    if (typeof v0 === 'number') {
      if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.trunc(v);
    } else if (typeof v0 === 'string') {
      if (typeof v === 'string') out[k] = v.slice(0, 80);
    } else if (Array.isArray(v0)) {
      // i voti vengono validati a parte
    } else if (typeof v0 === 'object' && v0 !== null) {
      out[k] = sanifica(v0, v);
    }
  }
  return out as T;
}

/** Applica un salvataggio (anche parziale, di versione precedente o importato) allo stato. */
export function applicaSalvataggio(dati: unknown): void {
  const base = statoIniziale();
  const d = (typeof dati === 'object' && dati !== null ? dati : {}) as { voti?: unknown };
  Object.assign(G, sanifica(base, dati));
  const voti = Array.isArray(d.voti) ? d.voti : [];
  G.voti = base.voti.map((_, i) => vvcVoto(voti[i]));
  for (const k of ['Reputazione', 'Studio', 'Fama', 'Rapporti', 'Stato', 'FigTipa', 'Fortuna'] as const) {
    G[k] = vvc(G[k]);
  }
  G.sesso = G.sesso === 'F' ? 'F' : 'M';
  G.volume = vvc(G.volume);
}

// ---------------------------------------------------------------------------
// Salvataggi con nome (menu File > Apri / Salva con nome) e file esportati
// ---------------------------------------------------------------------------

export const NUM_SLOT = 3;

export interface InfoSlot {
  /** descrizione leggibile: nome, soldi, data di gioco */
  titolo: string;
  /** quando e' stato salvato (millisecondi dal 1970) */
  quando: number;
}

interface Busta {
  formato: 'tabboz-save';
  versione: 1;
  titolo: string;
  quando: number;
  dati: GameState;
}

function busta(titolo: string): Busta {
  return { formato: 'tabboz-save', versione: 1, titolo, quando: Date.now(), dati: G };
}

function leggiBusta(raw: string | null | undefined): Busta | null {
  if (!raw) return null;
  try {
    const b = JSON.parse(raw) as Partial<Busta>;
    if (b && b.formato === 'tabboz-save' && typeof b.dati === 'object' && b.dati !== null) {
      return {
        formato: 'tabboz-save',
        versione: 1,
        titolo: typeof b.titolo === 'string' ? b.titolo.slice(0, 80) : '',
        quando: typeof b.quando === 'number' && Number.isFinite(b.quando) ? b.quando : 0,
        dati: b.dati,
      };
    }
  } catch {
    /* non e' JSON */
  }
  return null;
}

const chiaveSlot = (n: number): string => `tabboz.slot.${n}`;

/** Informazioni sugli slot (null = vuoto). */
export function elencoSlot(): (InfoSlot | null)[] {
  const out: (InfoSlot | null)[] = [];
  for (let n = 1; n <= NUM_SLOT; n++) {
    let b: Busta | null = null;
    try {
      b = leggiBusta(archivio()?.getItem(chiaveSlot(n)));
    } catch {
      b = null;
    }
    out.push(b ? { titolo: b.titolo, quando: b.quando } : null);
  }
  return out;
}

export function SalvaSlot(n: number, titolo: string): boolean {
  try {
    const a = archivio();
    if (!a) return false;
    a.setItem(chiaveSlot(n), JSON.stringify(busta(titolo)));
    return true;
  } catch (e) {
    console.warn('Tabboz: salvataggio non riuscito', e);
    return false;
  }
}

export function CaricaSlot(n: number): boolean {
  let b: Busta | null = null;
  try {
    b = leggiBusta(archivio()?.getItem(chiaveSlot(n)));
  } catch {
    b = null;
  }
  if (!b) return false;
  applicaSalvataggio(b.dati);
  return true;
}

/** Testo di un file di salvataggio esportabile. */
export function EsportaSalvataggio(titolo: string): string {
  return JSON.stringify(busta(titolo));
}

/** Carica un salvataggio esportato. Ritorna false se il testo non e' un salvataggio valido. */
export function ImportaSalvataggio(testo: string): boolean {
  const b = leggiBusta(testo.trim());
  if (!b) return false;
  applicaSalvataggio(b.dati);
  return true;
}

function vvcVoto(v: unknown): number {
  return typeof v === 'number' && v >= 0 && v <= 10 ? Math.trunc(v) : 0;
}

/** Verifica Valori Chiave: limita un valore all'intervallo 0-100. */
export function vvc(i: number): number {
  if (!(i > 0)) return 0;
  return i > 100 ? 100 : Math.trunc(i);
}
