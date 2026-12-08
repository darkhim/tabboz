// Tabboz Simulator - TFR (trattamento di fine rapporto)
// Novita' della versione 2026: non esiste nell'originale.
// (C) 2026 Andrea Guglielmo — https://github.com/darkhim/tabboz

import { G } from '../core/state';
import { MB_ICONINFORMATION, MB_OK, MessageBox } from '../core/ui';
import { MostraSoldi } from '../core/util';

/** Come nella realta': matura uno stipendio ogni 13,5 pagati. */
const DIVISORE = 13.5;

/** Quota di TFR che matura su una paga. */
export function quotaTFR(paga: number): number {
  return Math.trunc(paga / DIVISORE);
}

/** Da chiamare ogni volta che viene pagato lo stipendio. */
export function maturaTFR(paga: number): void {
  G.tfr += quotaTFR(paga);
}

/**
 * Fine del rapporto di lavoro (dimissioni o licenziamento): aggiunge la quota
 * dei giorni lavorati dall'ultima paga e versa tutto il TFR nei soldi.
 * Va chiamata PRIMA di azzerare stipendio e giorni_di_lavoro.
 */
export async function liquidaTFR(): Promise<void> {
  const giorni = Math.min(Math.max(G.giorni_di_lavoro, 0), 30);
  maturaTFR(Math.trunc((G.stipendio * giorni) / 30));
  const tfr = G.tfr;
  G.tfr = 0;
  if (tfr <= 0) return;
  G.Soldi += tfr;
  await MessageBox(
    `Ti viene liquidato il TFR maturato in ditta: ${MostraSoldi(tfr)}`,
    'Liquidazione',
    MB_OK | MB_ICONINFORMATION,
  );
}
