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

/** Applica un salvataggio (anche parziale o di versione precedente) allo stato. */
export function applicaSalvataggio(dati: Partial<GameState>): void {
  const base = statoIniziale();
  Object.assign(G, base, dati);
  G.ScooterData = { ...base.ScooterData, ...dati.ScooterData };
  G.CellularData = { ...base.CellularData, ...dati.CellularData };
  G.AbbonamentData = { ...base.AbbonamentData, ...dati.AbbonamentData };
  G.voti = base.voti.map((_, i) => vvcVoto(dati.voti?.[i]));
  for (const k of ['Reputazione', 'Studio', 'Fama', 'Rapporti', 'Stato', 'FigTipa', 'Fortuna'] as const) {
    G[k] = vvc(G[k]);
  }
  G.sesso = G.sesso === 'F' ? 'F' : 'M';
}

function vvcVoto(v: unknown): number {
  return typeof v === 'number' && v >= 0 && v <= 10 ? Math.trunc(v) : 0;
}

/** Verifica Valori Chiave: limita un valore all'intervallo 0-100. */
export function vvc(i: number): number {
  if (!(i > 0)) return 0;
  return i > 100 ? 100 : Math.trunc(i);
}
