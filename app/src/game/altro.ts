/*
 * Tabboz Simulator
 * (C) Copyright 1997-2000 by Andrea Bonomi, Emanuele Caccialanza, Daniele Gazzarri
 * Porting TypeScript di zarrosim.c (About, Logo, Spegnimi, Configuration,
 * Versione 2026 (riscrittura TypeScript, interfaccia touch, web/iOS/Android, correzioni)
 * (C) 2026 Andrea Guglielmo — https://github.com/darkhim/tabboz
 * PersonalInfo, FormatTabboz). Licenza GNU GPL v3 o successiva.
 */
import { VERSION } from '../core/costanti';
import { G, SalvaTutto, ao } from '../core/state';
import {
  MB_ICONINFORMATION, MB_OK, MessageBox, apriFinestra, h, img, pulsante, pulsanteOk, MB_YESNO, MB_ICONQUESTION, IDYES, applicaTestoGrande } from '../core/ui';
import { LoadString, TabbozPlaySound, bmp, icona, random } from '../core/util';
import { ResetMe } from './principale';
import { ScooterMem } from './scooter';
import { CalcolaStudio } from './scuola';
import { InfoMese } from './tempo';

const Andrea = () => LoadString(10);
const Caccia = () => LoadString(11);
const Daniele = () => LoadString(12);

async function Atinom(): Promise<void> {
  await MessageBox(
    "Il biglietto e' valido solo dopo la convalida.Il biglietto deve essere conservato per tutta la durata del viaggio. Il diritto a viaggiare cessa al termine della tratta corrispondente al valore del biglietto. Il passeggero che al controllo non fosse in grado di presentare il biglietto o lo presentasse irriconoscibile, o comunque non valido, verra' abbattuto. La notifica del decesso verra' inviata ai parenti solo previo pagamento delle spese postali.",
    'Norme di utilizzo',
    MB_OK | MB_ICONINFORMATION,
  );
}

/********************************************************************/
/* About...                                                         */
/********************************************************************/

export async function About(): Promise<void> {
  let cheat = 0;
  await apriFinestra({
    title: 'About Tabboz Simulator',
    build(win) {
      const logo = img(bmp(1257));
      logo.addEventListener('click', () => {
        cheat = cheat + 1;
        if (cheat < 10) return;
        const buf = `${G.Nome} ${G.Cognome}`;
        if (buf === LoadString(13)) {
          // Dino...
          G.Soldi += 1000;
          G.Reputazione = random(4);
          G.Fama = random(40);
        }
        if (buf === LoadString(14)) {
          // Fratello di Dino...
          G.Soldi += 1000;
          G.Reputazione = random(30);
          G.Fama = random(5);
        }
        if (buf === Daniele()) {
          // Murdock, ti regala una macchinina...
          G.ScooterData = { ...ScooterMem[7] };
          G.benzina = 850;
          G.Reputazione = 100;
        }
        if (buf === Caccia()) {
          // Caccia fa' aumentare i dindi...
          G.Soldi += 10000;
          G.Fama = 100;
        }
        if (buf === Andrea()) {
          // Io porto la scuola e la tipa al 100%
          for (let i = 1; i < 10; i++) G.voti[i] = 10;
          CalcolaStudio();
          if (G.Rapporti > 1) G.Rapporti = 100;
          G.impegno = 100;
          G.numeroditta = 1;
          G.stipendio = 5000;
        }
        cheat = 0;
      });

      win.body.append(
        h(
          'div',
          { class: 'row' },
          h('div', { class: 'col' }, img(icona('SCOOTER')), img(icona('ZEURO'))),
          h(
            'div',
            { class: 'col grow' },
            h('div', { class: 'grassetto' }, 'Tabboz simulator 32bit'),
            h('div', null, `${VERSION} — web, iOS, Android`),
            h('div', null, `Copyright (C) 1997-2001 by ${LoadString(2)}`),
            h('div', null, 'Copyright (C) 2026 by Andrea Guglielmo'),
          ),
        ),
        h('div', { class: 'col centro' }, logo),
        h(
          'div',
          { class: 'griglia2 incasso' },
          h('div', null, 'Created by:'),
          h('div', { class: 'col' }, h('div', null, Andrea()), h('div', null, Caccia()), h('div', null, Daniele())),
          h('div', null, 'Beta testers:'),
          h('div', { class: 'col' }, h('div', null, LoadString(13)), h('div', null, LoadString(14))),
          h('div', null, 'Versione 2026:'),
          h('div', null, 'Andrea Guglielmo'),
        ),
        h(
          'div',
          { class: 'row' },
          img(icona('REDBABY')),
          h(
            'p',
            { class: 'testo grow' },
            "Questo programma contiene un linguaggio talvolta offensivo; ogni riferimento a persone e cose e' puramente casuale.",
          ),
        ),
        h('p', { class: 'testo' }, 'http://github.com/darkhim/tabboz\nSoftware libero, licenza GNU GPL v3.'),
        h('div', { class: 'griglia2' }, pulsante('Norme di utilizzo', Atinom), pulsanteOk(win)),
      );
    },
  });
}

/********************************************************************/
/* Logo...                                                          */
/********************************************************************/

export async function Logo(fase_di_avvio: boolean): Promise<void> {
  TabbozPlaySound(0);
  await apriFinestra({
    title: 'Tabboz Simulator',
    class: 'logo',
    closable: false,
    build(win) {
      const timer = fase_di_avvio ? setTimeout(() => win.close(), 10000) : undefined; // 10 secondi
      const logo = img(bmp(1202));
      // Riga aggiunta dalla versione 2026: il bitmap originale resta intatto.
      const crediti = h('div', { class: 'logo-porting' }, `${VERSION} — ©2026 Andrea Guglielmo`);
      const chiudi = (): void => {
        if (timer !== undefined) clearTimeout(timer);
        win.close();
      };
      logo.addEventListener('click', chiudi);
      crediti.addEventListener('click', chiudi);
      win.body.append(logo, crediti);
    },
  });
}

/********************************************************************/
/* Spegnimi...                                                      */
/********************************************************************/

/** Ritorna 0 = resta dentro, 1 = uscita, 2 = shutdown. */
export async function Spegnimi(): Promise<number> {
  let boolean_shutdown = 1; // uscita normale...
  const r = await apriFinestra<number>({
    title: 'Fine della sessione del Tabboz Simulator',
    icon: icona('ZSPEGNIMI'),
    onCloseRequest: (win) => win.close(0),
    build(win) {
      const radio = (valore: number, etichetta: string) => {
        const id = `spegni${valore}`;
        const input = h('input', { type: 'radio', name: 'spegnimi', id, checked: valore === 1 });
        input.addEventListener('change', () => (boolean_shutdown = valore));
        return h('div', { class: 'field-row' }, input, h('label', { htmlFor: id }, etichetta));
      };
      win.body.append(
        h(
          'div',
          { class: 'row' },
          img(icona('ZSPEGNIMI')),
          h(
            'div',
            { class: 'col grow' },
            h('div', null, 'Scegli una delle seguenti opzioni:'),
            radio(1, 'Chiudi il Tabboz Simulator'),
            radio(2, 'Spegni il computer ed esci di casa'),
          ),
        ),
        h(
          'div',
          { class: 'griglia3' },
          pulsante('OK', () => win.close(boolean_shutdown), 'default'),
          pulsante('Cancel', () => win.close(0)),
          pulsante('Help', async () => {
            await MessageBox(
              "'Spegni il computer ed esci di casa'\n\nPubblicita' Progresso per il recupero dei giovani disadattati a causa dei computer sponsorizzata da Obscured Truckware.",
              'Guida del Tabboz Simulator',
              MB_OK,
            );
          }),
        ),
      );
    },
  });
  return r ?? 0;
}

/********************************************************************/
/* Configuration...                                                 */
/********************************************************************/

export async function Configuration(): Promise<void> {
  await apriFinestra({
    title: 'Configuration',
    onCloseRequest(win) {
      SalvaTutto();
      win.close();
    },
    build(win) {
      const livelli: [number, string][] = [
        [20, "I'm too young be a tabbozzo."],
        [15, 'Hey, not to rough.'],
        [10, 'Hurt me plenty.'],
        [5, 'Ultra-violence.'],
        [0, 'Nightmare. (Like my real life...)'],
      ];
      // Come nell'originale: viene selezionato il livello piu' alto <= Fortuna.
      const attuale = livelli.find(([f]) => G.Fortuna >= f)![0];
      const skill = h('fieldset', null, h('legend', null, 'Choose Skill level:'));
      for (const [fortuna, etichetta] of livelli) {
        const id = `skill${fortuna}`;
        const input = h('input', { type: 'radio', name: 'skill', id, checked: fortuna === attuale });
        input.addEventListener('change', () => (G.Fortuna = fortuna));
        skill.append(h('div', { class: 'field-row' }, input, h('label', { htmlFor: id }, etichetta)));
      }

      const casella = (etichetta: string, chiave: 'sound_active' | 'STARTcmdShow' | 'euro' | 'timer_active') => {
        const id = `cfg_${chiave}`;
        const input = h('input', { type: 'checkbox', id, checked: !!G[chiave] });
        input.addEventListener('change', () => (G[chiave] = G[chiave] ? 0 : 1));
        return h('div', { class: 'field-row' }, input, h('label', { htmlFor: id }, etichetta));
      };
      const misc = h(
        'fieldset',
        null,
        h('legend', null, 'Misc:'),
        casella('Enable Sounds', 'sound_active'),
        casella('Enable Startup Logo', 'STARTcmdShow'),
        casella('Enable Euro', 'euro'),
        casella('Enable Timer', 'timer_active'),
      );

      // Versione 2026: volume e testo grande.
      const volume = h('input', { type: 'range', min: '0', max: '100', step: '10', value: String(G.volume), id: 'cfg_volume' });
      volume.addEventListener('change', () => {
        G.volume = Number(volume.value);
        TabbozPlaySound(0); // anteprima
      });
      const grande = h('input', { type: 'checkbox', id: 'cfg_testo', checked: !!G.testo_grande });
      grande.addEventListener('change', () => {
        G.testo_grande = G.testo_grande ? 0 : 1;
        applicaTestoGrande(!!G.testo_grande);
      });
      const comodita = h(
        'fieldset',
        null,
        h('legend', null, 'Schermo e audio:'),
        h('div', { class: 'field-row' }, h('label', { htmlFor: 'cfg_volume' }, 'Volume'), volume),
        h('div', { class: 'field-row' }, grande, h('label', { htmlFor: 'cfg_testo' }, 'Testo grande')),
      );

      win.body.append(
        skill,
        misc,
        comodita,
        h(
          'div',
          { class: 'griglia2' },
          pulsante('reset', async () => {
            // Versione 2026: prima bastava un tocco sbagliato per azzerare la partita.
            const r = await MessageBox(
              'Vuoi davvero ricominciare da capo ? La partita in corso andra\' persa (puoi salvarla prima con File > Salva con nome).',
              'Reset',
              MB_YESNO | MB_ICONQUESTION,
            );
            if (r === IDYES) await FormatTabboz(false);
          }),
          pulsante('OK', () => {
            SalvaTutto();
            win.close();
          }, 'default'),
        ),
      );
    },
  });
}

/********************************************************************/
/* Personal Information...                                          */
/********************************************************************/

export async function PersonalInfo(): Promise<void> {
  await apriFinestra({
    title: 'Personal Information',
    icon: icona('ZCOMUNE'),
    onCloseRequest(win) {
      SalvaTutto();
      win.close();
    },
    build(win) {
      type Chiave = 'Nome' | 'Cognome' | 'City' | 'Street' | 'Residenza';
      const testo = (chiave: Chiave, max: number) => {
        const input = h('input', { type: 'text', value: G[chiave], maxLength: max });
        input.addEventListener('input', () => (G[chiave] = input.value));
        return input;
      };
      const riga = (etichetta: string, valore: Node | string) =>
        h('tr', null, h('td', null, etichetta), h('td', null, valore));

      let professione: string;
      if (G.numeroditta < 1) professione = G.sesso === 'M' ? 'Studente' : 'Studentessa';
      else professione = `Sfruttat${ao()}`;

      win.body.append(
        h(
          'table',
          { class: 'carta incasso bianco' },
          h(
            'tbody',
            null,
            riga('Cognome', testo('Cognome', 29)),
            riga('Nome', testo('Nome', 29)),
            riga(`Nat${ao()} il`, ` ${G.comp_giorno} ${InfoMese[G.comp_mese - 1].nome}`),
            riga('(atto n.', `${G.comp_giorno * 13 + G.comp_mese * 3 + 6070}  P. 1  S. A)`),
            riga('a', testo('City', 49)),
            riga('Cittadinanza', 'Italiana'),
            riga('Residenza', testo('Residenza', 49)),
            riga('Via', testo('Street', 49)),
            riga('Stato civile', G.sesso === 'M' ? 'Celibe' : 'Libera'),
            riga('Professione', professione),
          ),
        ),
        h(
          'div',
          { class: 'row' },
          img(icona('ZCOMUNE')),
          h('div', { class: 'grow' }),
          pulsante('OK', () => {
            SalvaTutto();
            win.close();
          }, 'default'),
        ),
      );
    },
  });
}

//*******************************************************************
// Formattazione iniziale Tabbozzo (scelta sesso, nome...)
//*******************************************************************

export async function FormatTabboz(firsttime: boolean): Promise<void> {
  // Versione 2026: nessuna scelta preselezionata (prima era "Random" e bastava
  // premere Start per ritrovarsi con un sesso tirato a sorte senza accorgersene).
  let tmpsesso: 'M' | 'F' | null = null;
  let tmpeuro = G.euro ? 1 : 0;
  await apriFinestra({
    title: 'Format - Tabboz',
    closable: !firsttime,
    build(win) {
      const radio = (id: string, etichetta: string, scegli: () => void, checked = false, gruppo = 'formato') => {
        const input = h('input', { type: 'radio', name: gruppo, id, checked });
        input.addEventListener('change', () => {
          scegli();
          start.disabled = tmpsesso === null;
        });
        return h('div', { class: 'field-row' }, input, h('label', { htmlFor: id }, etichetta));
      };
      const spenta = (etichetta: string) => {
        const id = `fmt_${etichetta.replace(/\W/g, '')}`;
        return h(
          'div',
          { class: 'field-row' },
          h('input', { type: 'checkbox', id, disabled: true }),
          h('label', { htmlFor: id }, etichetta),
        );
      };
      const chiudi = pulsante('Close', () => win.close());
      const start = pulsante('Start', () => {
        if (tmpsesso === null) return;
        // Versione 2026: il sesso va impostato prima di ResetMe, altrimenti nome
        // e cognome venivano scelti in base al sesso precedente.
        G.sesso = tmpsesso;
        ResetMe(false);
        G.euro = tmpeuro;
        win.close();
      }, 'default');
      start.disabled = true;
      // Alla prima esecuzione non si puo' annullare: bisogna "formattare".
      chiudi.disabled = firsttime;

      win.body.append(
        h('div', null, 'Capacity:'),
        h('select', null, h('option', null, '3.5", 1.44MB, 512 bytes/sector')),
        h(
          'fieldset',
          null,
          h('legend', null, 'Format type'),
          radio('fmt_male', 'Male (tabbozzo)', () => (tmpsesso = 'M')),
          radio('fmt_female', 'Female (tabbozza)', () => (tmpsesso = 'F')),
          radio('fmt_random', 'Random', () => (tmpsesso = random(2) === 1 ? 'M' : 'F')),
        ),
        h(
          'fieldset',
          null,
          h('legend', null, 'Currency'),
          radio('fmt_lire', 'Lire', () => (tmpeuro = 0), tmpeuro === 0, 'valuta'),
          radio('fmt_euro', 'Euro', () => (tmpeuro = 1), tmpeuro === 1, 'valuta'),
        ),
        h(
          'fieldset',
          null,
          h('legend', null, 'Other options'),
          h('div', null, 'Label:'),
          h('input', { type: 'text', disabled: true }),
          spenta('No Label'),
          spenta('Display summary when finished'),
          spenta('Copy system files'),
        ),
        h(
          'div',
          { class: 'griglia2' },
          start,
          chiudi,
        ),
      );
    },
  });
}
