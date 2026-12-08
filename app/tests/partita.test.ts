/*
 * Partita simulata: tre anni di gioco con numeri casuali fissati.
 * Serve a due cose: controllare che lo stato resti sempre valido, e accorgersi
 * subito se una modifica cambia le regole (lo stato finale e' salvato in uno
 * snapshot: se cambia di proposito, va rigenerato con `npx vitest run -u`).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

/** Generatore deterministico (mulberry32). */
function seminato(seme: number): () => number {
  let a = seme >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let risposte: () => number = seminato(1);
const messaggi: string[] = [];

// Niente DOM nei test: le finestre si "chiudono" subito e alle domande
// Si'/No risponde il generatore.
vi.mock('../src/core/ui', async (originale) => {
  const vero = await originale<typeof import('../src/core/ui')>();
  return {
    ...vero,
    MessageBox: async (testo: string, _titolo: string, flags = 0) => {
      messaggi.push(testo);
      if ((flags & 0xf) === vero.MB_YESNO) return risposte() < 0.5 ? vero.IDYES : vero.IDNO;
      return vero.IDOK;
    },
    apriFinestra: async () => undefined,
  };
});

import { G, applicaSalvataggio, statoIniziale } from '../src/core/state';
import { Evento } from '../src/game/eventi';
import { ResetMe } from '../src/game/principale';
import { ScooterMem } from '../src/game/scooter';
import { CalcolaStudio } from '../src/game/scuola';
import { InfoMese } from '../src/game/tempo';

function controllaStato(giorno: number): void {
  const dove = `giorno ${giorno}`;
  for (const k of ['Fama', 'Reputazione', 'Studio', 'Rapporti'] as const) {
    expect(G[k], `${k} ${dove}`).toBeGreaterThanOrEqual(0);
    expect(G[k], `${k} ${dove}`).toBeLessThanOrEqual(100);
  }
  expect(G.Soldi, `Soldi ${dove}`).toBeGreaterThanOrEqual(0);
  expect(G.x_mese, dove).toBeGreaterThanOrEqual(1);
  expect(G.x_mese, dove).toBeLessThanOrEqual(12);
  expect(G.x_giorno, dove).toBeGreaterThanOrEqual(1);
  expect(G.x_giorno, dove).toBeLessThanOrEqual(InfoMese[G.x_mese - 1].num_giorni + 1); // +1: 29 febbraio
  expect(G.x_giornoset, dove).toBeGreaterThanOrEqual(1);
  expect(G.x_giornoset, dove).toBeLessThanOrEqual(7);
  for (const v of G.voti) {
    expect(v, `voto ${dove}`).toBeGreaterThanOrEqual(0);
    expect(v, `voto ${dove}`).toBeLessThanOrEqual(10);
  }
  for (const [k, v] of Object.entries(G)) {
    if (typeof v === 'number') expect(Number.isInteger(v), `${k} intero ${dove}`).toBe(true);
  }
}

async function gioca(seme: number, sesso: 'M' | 'F', giorni: number): Promise<void> {
  vi.spyOn(Math, 'random').mockImplementation(seminato(seme));
  risposte = seminato(seme + 1000);
  messaggi.length = 0;
  applicaSalvataggio(statoIniziale());
  G.sesso = sesso;
  ResetMe(false);
  // Un personaggio "avviato", cosi' vengono esercitati piu' rami possibile:
  // scooter, telefonino con credito, tipa, lavoro, voti discreti.
  G.Soldi = 500;
  G.Fama = 60;
  G.Reputazione = 60;
  G.ScooterData = { ...ScooterMem[3] };
  G.benzina = 20;
  G.CellularData = { dual: 0, fama: 2, stato: 100, prezzo: 100, nome: 'Telefonino' };
  G.AbbonamentData = { abbonamento: 0, dualonly: 0, creditorest: 50, fama: 0, prezzo: 50, nome: 'Ricarica' };
  G.Rapporti = 50;
  G.FigTipa = 60;
  G.Nometipa = 'Samantha';
  G.numeroditta = 1;
  G.impegno = 50;
  G.stipendio = 1000;
  G.sizze = 20;
  for (let i = 1; i < 10; i++) G.voti[i] = 6;
  CalcolaStudio();

  for (let g = 1; g <= giorni; g++) {
    await Evento();
    controllaStato(g);
  }
}

describe('partita simulata', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('tre anni da tabbozzo: stato sempre valido e risultato invariato', async () => {
    await gioca(1997, 'M', 1100);
    expect(G.giorni_giocati).toBe(1100);
    expect(messaggi.length).toBeGreaterThan(100);
    expect(JSON.parse(JSON.stringify(G))).toMatchSnapshot();
  });

  it('tre anni da tabbozza: stato sempre valido e risultato invariato', async () => {
    await gioca(2026, 'F', 1100);
    expect(JSON.parse(JSON.stringify(G))).toMatchSnapshot();
  });

  it('semi diversi: lo stato resta valido', async () => {
    for (const seme of [3, 7, 42, 100, 31337]) {
      await gioca(seme, seme % 2 ? 'M' : 'F', 400);
    }
  });
});
