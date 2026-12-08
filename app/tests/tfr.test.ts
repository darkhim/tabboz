/* TFR (versione 2026): maturazione sulle paghe e liquidazione a fine rapporto. */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const messaggi: string[] = [];
vi.mock('../src/core/ui', async (originale) => {
  const vero = await originale<typeof import('../src/core/ui')>();
  return {
    ...vero,
    MessageBox: async (testo: string) => {
      messaggi.push(testo);
      return vero.IDOK;
    },
  };
});

import { G, applicaSalvataggio, statoIniziale } from '../src/core/state';
import { Giorno } from '../src/game/tempo';
import { liquidaTFR, maturaTFR, quotaTFR } from '../src/game/tfr';

describe('TFR', () => {
  beforeEach(() => {
    applicaSalvataggio(statoIniziale());
    messaggi.length = 0;
  });

  it('matura uno stipendio ogni 13,5 pagati', () => {
    expect(quotaTFR(1350)).toBe(100);
    expect(quotaTFR(1000)).toBe(74);
    maturaTFR(1350);
    maturaTFR(1350);
    expect(G.tfr).toBe(200);
  });

  it('matura il giorno di paga insieme allo stipendio', async () => {
    Object.assign(G, { numeroditta: 1, impegno: 50, stipendio: 1350, giorni_di_lavoro: 40, x_giorno: 26, x_mese: 3, Soldi: 0 });
    await Giorno();
    expect(G.Soldi).toBe(1350);
    expect(G.tfr).toBe(100);
  });

  it('alla fine del rapporto versa il maturato piu la quota dei giorni non ancora pagati', async () => {
    Object.assign(G, { stipendio: 1350, giorni_di_lavoro: 15, tfr: 300, Soldi: 10 });
    await liquidaTFR();
    expect(G.tfr).toBe(0);
    expect(G.Soldi).toBe(10 + 300 + 50);
    expect(messaggi.some((m) => m.includes('TFR'))).toBe(true);
  });

  it('senza nulla di maturato non versa e non avvisa', async () => {
    Object.assign(G, { stipendio: 0, giorni_di_lavoro: 0, tfr: 0, Soldi: 10 });
    await liquidaTFR();
    expect(G.Soldi).toBe(10);
    expect(messaggi).toHaveLength(0);
  });
});
