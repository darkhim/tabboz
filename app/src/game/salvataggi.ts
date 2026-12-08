/*
 * Tabboz Simulator
 * Versione 2026 (riscrittura TypeScript, interfaccia touch, web/iOS/Android, correzioni)
 * (C) 2026 Andrea Guglielmo — https://github.com/darkhim/tabboz
 * Licenza GNU GPL v3 o successiva.
 *
 * File > Apri... / Salva con nome...: nell'originale leggevano e scrivevano un
 * file .tbz; qui ci sono tre partite salvate sul dispositivo piu' l'esportazione
 * e l'importazione su file (per spostare una partita tra dispositivi).
 */
import {
  CaricaSlot,
  EsportaSalvataggio,
  G,
  ImportaSalvataggio,
  NUM_SLOT,
  SalvaSlot,
  SalvaTutto,
  elencoSlot,
  flags,
} from '../core/state';
import {
  IDYES,
  MB_ICONINFORMATION,
  MB_ICONQUESTION,
  MB_ICONSTOP,
  MB_OK,
  MB_YESNO,
  MessageBox,
  apriFinestra,
  h,
  pulsante,
  applicaTestoGrande,
} from '../core/ui';
import { consegnaFile, copiaTesto } from '../core/piattaforma';
import { MostraSoldi } from '../core/util';
import { CalcolaStudio } from './scuola';
import { InfoMese } from './tempo';

/** "Tizio Caio — 10000 L. — 30 Settembre" */
function titoloPartita(): string {
  return `${G.Nome} ${G.Cognome} — ${MostraSoldi(G.Soldi)} — ${G.x_giorno} ${InfoMese[G.x_mese - 1].nome}`;
}

function quando(ms: number): string {
  return ms ? new Date(ms).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' }) : '';
}

/** Dopo aver caricato una partita: ricalcola i valori derivati e salva. */
function partitaCaricata(): void {
  CalcolaStudio();
  flags.TabbozRedraw = 1;
  applicaTestoGrande(!!G.testo_grande);
  SalvaTutto();
}

function rigaSlot(n: number, onClick: () => void | Promise<void>, disabilitato: boolean): HTMLElement {
  const info = elencoSlot()[n - 1];
  const b = pulsante(
    [
      h('b', null, `Partita ${n}`),
      h('br'),
      info ? info.titolo : '(vuota)',
      info ? h('br') : null,
      info ? h('small', null, quando(info.quando)) : null,
    ],
    onClick,
    'slot',
  );
  b.disabled = disabilitato;
  return b;
}

/** File > Salva con nome... */
export async function SalvaConNome(): Promise<void> {
  await apriFinestra({
    title: 'Salva con nome',
    build(win) {
      const lista = h('div', { class: 'col' });
      const ridisegna = (): void => {
        lista.replaceChildren(
          ...Array.from({ length: NUM_SLOT }, (_, i) =>
            rigaSlot(
              i + 1,
              async () => {
                if (elencoSlot()[i]) {
                  const r = await MessageBox(
                    `La partita ${i + 1} contiene gia' un salvataggio. Vuoi sovrascriverlo ?`,
                    'Salva con nome',
                    MB_YESNO | MB_ICONQUESTION,
                  );
                  if (r !== IDYES) return;
                }
                if (SalvaSlot(i + 1, titoloPartita())) {
                  ridisegna();
                } else {
                  await MessageBox(
                    'Non sono riuscito a salvare: lo spazio del dispositivo potrebbe essere esaurito.',
                    'Salva con nome',
                    MB_OK | MB_ICONSTOP,
                  );
                }
              },
              false,
            ),
          ),
        );
      };
      ridisegna();

      win.body.append(
        h('p', { class: 'testo' }, 'Scegli dove salvare la partita in corso:'),
        lista,
        h(
          'fieldset',
          null,
          h('legend', null, 'Su file'),
          h('p', { class: 'testo' }, 'Per conservare la partita o portarla su un altro dispositivo.'),
          h(
            'div',
            { class: 'griglia2' },
            pulsante('Esporta file...', async () => {
              const nome = `tabboz-${G.Nome}-${G.Cognome}.json`.replace(/[^\w.-]+/g, '_');
              if (!(await consegnaFile(nome, EsportaSalvataggio(titoloPartita())))) {
                await MessageBox(
                  'Questo dispositivo non permette di creare il file. Usa "Copia testo" e incollalo dove vuoi conservarlo.',
                  'Esporta',
                  MB_OK | MB_ICONINFORMATION,
                );
              }
            }),
            pulsante('Copia testo', async () => {
              const ok = await copiaTesto(EsportaSalvataggio(titoloPartita()));
              await MessageBox(
                ok
                  ? 'Partita copiata negli appunti. Incollala in una nota o in un messaggio per conservarla.'
                  : 'Questo dispositivo non permette di copiare negli appunti.',
                'Copia testo',
                MB_OK | (ok ? MB_ICONINFORMATION : MB_ICONSTOP),
              );
            }),
          ),
        ),
        h('div', { class: 'mb-pulsanti' }, pulsante('Chiudi', () => win.close(), 'default')),
      );
    },
  });
}

/** File > Apri... */
export async function Apri(): Promise<void> {
  await apriFinestra({
    title: 'Apri',
    build(win) {
      const conferma = async (): Promise<boolean> =>
        (await MessageBox(
          'La partita in corso verra\' sostituita da quella che stai aprendo. Continuare ?',
          'Apri',
          MB_YESNO | MB_ICONQUESTION,
        )) === IDYES;

      const importa = async (testo: string): Promise<void> => {
        if (!testo.trim()) return;
        // Controllo di validita' prima di chiedere conferma: non tocca la partita in corso.
        let valido = false;
        try {
          const b = JSON.parse(testo.trim()) as { formato?: unknown; dati?: unknown };
          valido = b?.formato === 'tabboz-save' && typeof b.dati === 'object' && b.dati !== null;
        } catch {
          valido = false;
        }
        if (!valido) {
          await MessageBox('Questo non e\' un salvataggio del Tabboz Simulator.', 'Apri', MB_OK | MB_ICONSTOP);
          return;
        }
        if (!(await conferma())) return;
        if (ImportaSalvataggio(testo)) {
          partitaCaricata();
          win.close();
        }
      };

      const sceltaFile = h('input', { type: 'file', accept: '.json,application/json,text/plain', class: 'nascosto' });
      sceltaFile.addEventListener('change', () => {
        const f = sceltaFile.files?.[0];
        sceltaFile.value = '';
        if (!f) return;
        if (f.size > 100_000) {
          void MessageBox('Il file e\' troppo grande per essere un salvataggio.', 'Apri', MB_OK | MB_ICONSTOP);
          return;
        }
        void f.text().then((t) => {
          testoFile = t;
          incolla.click();
        });
      });

      const areaTesto = h('textarea', { rows: 3, placeholder: 'Incolla qui il testo di una partita esportata' });
      // Pulsante unico per file e testo incollato, cosi' rispetta il blocco "una azione alla volta".
      let testoFile: string | undefined;
      const incolla = pulsante('Apri il testo incollato', async () => {
        const daFile = testoFile;
        testoFile = undefined;
        await importa(daFile ?? areaTesto.value);
      });

      win.body.append(
        h('p', { class: 'testo' }, 'Scegli la partita da aprire:'),
        h(
          'div',
          { class: 'col' },
          ...Array.from({ length: NUM_SLOT }, (_, i) =>
            rigaSlot(
              i + 1,
              async () => {
                if (!(await conferma())) return;
                if (CaricaSlot(i + 1)) {
                  partitaCaricata();
                  win.close();
                }
              },
              !elencoSlot()[i],
            ),
          ),
        ),
        h(
          'fieldset',
          null,
          h('legend', null, 'Da file'),
          sceltaFile,
          pulsante('Scegli file...', () => sceltaFile.click()),
          areaTesto,
          incolla,
        ),
        h('div', { class: 'mb-pulsanti' }, pulsante('Annulla', () => win.close(), 'default')),
      );
    },
  });
}
