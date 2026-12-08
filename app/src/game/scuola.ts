/*
 * Tabboz Simulator, (C) 1997-2000 Andrea Bonomi, Emanuele Caccialanza,
 * Daniele Gazzarri — porting TypeScript, licenza GNU GPL v3 o successiva.
 * Versione 2026 (riscrittura TypeScript, interfaccia touch, web/iOS/Android, correzioni)
 * (C) 2026 Andrea Guglielmo — https://github.com/darkhim/tabboz
 *
 * File C di origine: scuola.c
 */
import { G, flags } from '../core/state';
import { random, MostraSoldi, bmp, icona, TabbozPlaySound } from '../core/util';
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

/* MaterieMem[i].nome; il voto (MaterieMem[i].xxx) e' G.voti[i] */
export const MaterieNomi: string[] = [
  '---',
  'Agraria',
  'Fisica',
  "Attivita' culturali" /* fine alla 0.6.3 era "culurali..." */,
  "Attivita' matematiche",
  'Scienze industriali',
  'Elettrochimica',
  'Petrolchimica',
  'Filosofia aziendale' /* fino alla 0.5.3 "aziendale" aveva due zeta... */,
  'Metallurgia',
];

/* Variabile globale `scelta` dell'originale (materia selezionata) */
let scelta = 1;

/********************************************************************/
/* Scuola...                                                        */
/********************************************************************/

export async function Scuola(): Promise<void> {
  await apriFinestra({
    title: 'Scuola',
    icon: icona('ZSCUOLA'),
    build(win) {
      const soldi = campo('Soldi:');
      const reputazione = campo('Reputazione:');
      const studio = campo('Profitto scolastico:');
      const votiEl: HTMLElement[] = [];

      /* Scrive i voti nelle apposite caselle */
      function ScriviVoti(): void {
        flags.ScuolaRedraw = 0;

        soldi.set(MostraSoldi(G.Soldi));
        reputazione.set(`${G.Reputazione}/100`);
        studio.set(`${G.Studio}/100`);

        for (let i = 1; i < 10; i++) votiEl[i].textContent = String(G.voti[i]);
      }

      /* Aggiorna */
      function Aggiorna(): void {
        CalcolaStudio();

        if (flags.ScuolaRedraw === 1) ScriviVoti();

        soldi.set(MostraSoldi(G.Soldi));
        reputazione.set(`${G.Reputazione}/100`);
        studio.set(`${G.Studio}/100`);

        votiEl[scelta].textContent = String(G.voti[scelta]);
      }

      const bCorrompi = pulsante('Corrompi', async () => {
        /* Corrompi i professori */
        if (!(await CheckVacanza())) {
          /* 21 Apr 1998 - I valori dei soldi e' meglio che siano sempre pari, in modo da facilitare la divisione x gli euro... */
          const i = 30 + random(30) * 2;
          const i2 = await MessageBox(
            `Ma... forse per ${MostraSoldi(i)} potrei dimenticare i tuoi ultimi compiti in classe...`,
            'Corrompi i professori',
            MB_YESNO | MB_ICONQUESTION,
          );

          if (i2 === IDYES) {
            if (G.Soldi >= i) {
              G.Soldi -= i;
              G.voti[scelta] += 3;
              if (G.voti[scelta] > 10) G.voti[scelta] = 10;
            } else {
              /* Versione 2026: nell'originale la condizione era "< 2" (voto negativo, e
                 nessuna punizione per i voti alti). Ora e' "> 2", come nella minaccia fallita. */
              if (G.voti[scelta] > 2) G.voti[scelta] -= 2;
              await MessageBox(
                'Cosa ??? Prima cerchi di corrompermi, poi si scopre che non hai abbastanza soldi !!!',
                'Errore critico',
                MB_OK | MB_ICONSTOP,
              );
            }
          }

          await Evento();
          Aggiorna();
        }
      });

      const bMinaccia = pulsante('Minaccia', async () => {
        /* Minaccia-Seduci i professori */
        if (!(await CheckVacanza())) {
          if (G.sesso === 'M') {
            // Maschietto - minaccia prof.
            if (G.Reputazione >= 30 || random(10) < 1) {
              G.voti[scelta] += 2;
              if (G.voti[scelta] > 10) G.voti[scelta] = 10;
            } else {
              TabbozPlaySound(402);
              await MessageBox(
                "Cosa ??? Credi di farmi paura piccolo pezzettino di letame vestito da zarro... Deve ancora nasce chi puo' minacciarmi...",
                'Bella figura',
                MB_OK | MB_ICONINFORMATION,
              );
              if (G.Reputazione > 3) G.Reputazione -= 2;

              if (G.voti[scelta] > 2) G.voti[scelta] -= 1;
            }
          } else {
            // Femminuccia - seduci prof.
            if (G.Fama >= 50 || random(10) < 2) {
              G.voti[scelta] += 2;
              if (G.voti[scelta] > 10) G.voti[scelta] = 10;
            } else {
              TabbozPlaySound(402);
              await MessageBox(
                'Infastidito dalla tua presenza, il prof ti manda via a calci.',
                'Bella figura',
                MB_OK | MB_ICONINFORMATION,
              );
              if (G.Reputazione > 3) G.Reputazione -= 2;

              if (G.voti[scelta] > 2) G.voti[scelta] -= 1;
            }
          }

          Aggiorna();
          await Evento();
        }
      });

      const bStudia = pulsante('Studia', async () => {
        /* Studia */
        if (!(await CheckVacanza())) {
          if (G.Reputazione > 10) /* Studiare costa fatica... */ G.Reputazione -= 5; /* (oltre che Reputazione e Fama...) */

          if (G.Fama > 5) G.Fama -= 1;

          G.voti[scelta] += 1;
          if (G.voti[scelta] > 10) G.voti[scelta] = 10;

          Aggiorna();
          await Evento();
        }
      });

      function scriviPulsanti(): void {
        bCorrompi.textContent = `Corrompi il prof di ${MaterieNomi[scelta]}`;
        if (G.sesso === 'M') bMinaccia.textContent = `Minaccia il prof di ${MaterieNomi[scelta]}`;
        else bMinaccia.textContent = `Seduci il prof di ${MaterieNomi[scelta]}`;
        bStudia.textContent = `Studia ${MaterieNomi[scelta]}`;
      }

      /* Radio 110..118 (materie) con accanto il voto (120..128) */
      const materie = h('div', { class: 'col' });
      for (let i = 1; i < 10; i++) {
        const id = `scuola_materia_${i}`;
        const radio = h('input', { type: 'radio', name: 'scuola_materia', id, checked: i === 1 });
        radio.addEventListener('change', () => {
          if (!radio.checked) return;
          scelta = i;
          scriviPulsanti();
        });
        votiEl[i] = h('span', { class: 'campo-valore', style: 'min-width: 32px' });
        materie.append(
          h(
            'div',
            { class: 'row' },
            h('div', { class: 'field-row grow' }, radio, h('label', { htmlFor: id }, `${MaterieNomi[i]}:`)),
            votiEl[i],
          ),
        );
      }

      /* WM_INITDIALOG */
      scelta = 1; /* Seleziona agraria */
      scriviPulsanti();

      CalcolaStudio();
      ScriviVoti(); /* Scrive i voti, soldi, reputazione e studio nelle apposite caselle */

      win.body.append(
        h('div', { class: 'col centro' }, img(bmp(1249))),
        materie,
        h('div', { class: 'azioni' }, bStudia, bMinaccia, bCorrompi),
        studio.el,
        reputazione.el,
        soldi.el,
        pulsanteOk(win),
      );
    },
  });
}

/* Calcola Studio */
export function CalcolaStudio(): void {
  let i2 = 0;
  for (let i = 1; i < 10; i++) i2 += G.voti[i];

  i2 = i2 * 10;

  G.Studio = Math.trunc(i2 / 9);
}

async function CheckVacanza(): Promise<boolean> {
  if (G.x_vacanza !== 0) {
    await MessageBox('Non puoi andare a scuola in un giorno di vacanza !', 'Scuola', MB_OK | MB_ICONINFORMATION);
    return true;
  } else return false;
}
