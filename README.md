<div align="center">

<img src="resources/icons/ZARROSIM.gif" width="96" alt="Tabboz Simulator" />

# Tabboz Simulator

**Il simulatore di tabbozzo del 1997, riscritto per il browser e per il telefono.**

Scooter truccati, paghetta, due di picche, metallari e professori da corrompere:<br/>
tutto come allora, ma in tasca.

[![Deploy web](https://github.com/darkhim/tabboz/actions/workflows/deploy.yml/badge.svg)](https://github.com/darkhim/tabboz/actions/workflows/deploy.yml)
[![Native apps](https://github.com/darkhim/tabboz/actions/workflows/native.yml/badge.svg)](https://github.com/darkhim/tabboz/actions/workflows/native.yml)
[![License: GPL v3](https://img.shields.io/badge/license-GPLv3-blue.svg)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![Platforms](https://img.shields.io/badge/web%20·%20iOS%20·%20iPadOS%20·%20Android-008080)

### [▶ Gioca subito nel browser](https://darkhim.github.io/tabboz/)

</div>

<p align="center">
  <img src="docs/screenshots/principale.png" width="195" alt="Finestra principale" />
  <img src="docs/screenshots/scooter.png" width="195" alt="Scooter" />
  <img src="docs/screenshots/scuola.png" width="195" alt="Scuola" />
  <img src="docs/screenshots/tabacchi.png" width="195" alt="Bar Tabacchi" />
</p>

## Cos'è

Il **Tabboz Simulator** è un gioco italiano per Windows 3.1 scritto tra il 1997 e il 2000
da Andrea Bonomi, Emanuele Caccialanza e Daniele Gazzarri. Sei un tabbozzo (o una
tabbozza) di periferia e devi cavartela tra scuola, lavoro, compagnia, tipa e scooter.

Questo fork lo riscrive da zero in **TypeScript**, partendo dal sorgente C originale:

- 🎮 **Stesso gioco** — formule, eventi casuali, testi, grafica e suoni sono quelli
  originali
- 📱 **Fatto per il touch** — lo stile è Windows 98, ma finestre e pulsanti sono
  ridisegnati per stare su uno schermo da telefono
- 🌐 **Un solo codice** — sito web, PWA installabile, app iOS/iPadOS e app Android
- 💾 **Salvataggio automatico** sul dispositivo, funziona anche offline
- 🧩 **Niente framework** — TypeScript e DOM, 37 kB compressi di JavaScript

## Versione 2026.4

- **TFR nel lavoro**: a ogni stipendio matura una quota (stipendio diviso 13,5, senza
  trattenute) che viene liquidata quando il lavoro finisce, per dimissioni o
  licenziamento, compresa la quota dei giorni lavorati dopo l'ultima paga. Il maturato
  si vede nella finestra Lavoro.
- Corretti quattro difetti della 2026.3: giorni giocati contati a ogni riapertura,
  traguardi persi dentro una stessa finestra, suono d'avvio scartato su touch, testo
  grande non applicato aprendo una partita salvata.

## Versione 2026.3

- **Bilancio e traguardi** (Special → Bilancio): giorni giocati, record di soldi, fama,
  reputazione e profitto, e dieci traguardi da sbloccare.
- **Come si gioca** e **Dizionario 1998 → oggi** (menu Help): una guida rapida e il
  significato di *sizze*, *gibbotto*, *due di picche*… con l'equivalente di oggi.
- **Volume** regolabile e suoni che partono anche se richiesti prima del primo tocco.
- **Testo grande**, menu usabile da tastiera, conferma prima del reset della partita.
- **Avviso di nuova versione** nella web app rimasta aperta a lungo.
- **APK Android scaricabile** dalla [pagina delle release](https://github.com/darkhim/tabboz/releases/latest).
- Test automatici più profondi: partite simulate di tre anni con controlli di coerenza.

## Versione 2026.2

- **Apri / Salva con nome** — tre partite salvate sul dispositivo, più esportazione e
  importazione su file (o copia-incolla) per spostare una partita tra dispositivi
- **Schermata iniziale** — sesso del personaggio da scegliere esplicitamente (niente più
  "Random" preselezionato) e scelta tra lire ed euro
- **Timer** — come nell'originale, se lasci il gioco fermo sulla finestra principale
  dopo un paio di minuti passa un giorno (si disattiva da Special → Configuration)
- **Schermi larghi** — su tablet in orizzontale e computer la finestra principale è a
  due colonne
- **App native** — vibrazione al tocco, tasto indietro di Android (ed Esc da tastiera)
  che chiude la finestra in primo piano, identificativo `io.github.darkhim.tabboz`
- **Telefonata alla tipa** — senza credito e con meno di 5 in tasca i soldi non vanno
  più sotto zero
- **Controllo di fedeltà** — tutti i moduli sono stati riletti riga per riga contro il
  sorgente C: tabelle, soglie, formule ed eventi coincidono

## Versione 2026.1

Prima versione che si scosta dall'originale 0.92q, per correggere alcuni bug storici:

- **Soldi extra in Famiglia** — l'attesa ora scende di un giorno alla volta: prima
  restava ferma e i soldi extra non arrivavano mai
- **Voti a scuola** — la corruzione fallita toglie 2 al voto solo se è sopra il 2, e
  non lo porta più sotto zero
- **Nome del personaggio** — riformattando il tabbozzo, nome e cognome seguono il
  sesso appena scelto e non quello precedente
- **Anno bisestile** — torna ogni quattro anni, non più tutti gli anni dal secondo in poi

## Giocare

| Dove | Come |
| --- | --- |
| **Browser** | Apri <https://darkhim.github.io/tabboz/> |
| **iPhone / iPad** | Apri il link in Safari → Condividi → *Aggiungi a Home* |
| **Android** | Apri il link in Chrome → menu → *Installa app*, oppure scarica l'APK dalla [pagina delle release](https://github.com/darkhim/tabboz/releases/latest) (build di debug: per passare a una versione successiva va disinstallata la precedente, quindi prima esporta la partita da File → Salva con nome) |

## Cosa c'è dentro

| | |
| --- | --- |
| 🛵 **Scooter** | concessionario, officina, truccaggio di marmitta, carburatore, cilindrata e filtro, gare con la compagnia |
| 🏫 **Scuola** | nove materie da studiare, professori da minacciare, sedurre o corrompere, pagella a giugno |
| 🏭 **Lavoro** | annunci, quiz attitudinali, otto ditte, stipendio, scioperi e licenziamenti |
| 💘 **Tipa / Tipo** | cercala, telefonale, esci, e incassa i due di picche |
| 🪩 **Disco** | otto locali, con giorni di chiusura e selezione all'ingresso |
| 🛍️ **Negozi** | giubbotti, pantaloni e scarpe che cambiano l'aspetto del tabbozzo, tabaccaio, palestra, telefonino |
| 🎲 **Eventi** | metallari, camionisti, muri, piccioni, paghetta del sabato, feste e vacanze |

## Sviluppo

Serve Node.js 22 o successivo (24 per i comandi Capacitor).

```shell
cd app
npm install
npm run dev      # server di sviluppo
npm test         # test unitari
npm run build    # typecheck + build di produzione in app/dist
```

### App native

```shell
cd app
npm run cap:sync       # build web + copia nei progetti nativi
npm run cap:android    # apre Android Studio
npm run cap:ios        # apre Xcode (serve un Mac)
```

I progetti nativi sono in `app/android` e `app/ios`. L'identificativo dell'app è
`io.github.darkhim.tabboz` (`appId` in `app/capacitor.config.ts`).

### Com'è organizzato

```
app/                  la riscrittura TypeScript
  src/core/           stato del gioco, salvataggio, finestre e MessageBox
  src/game/           un modulo per ogni file C originale
  android/  ios/      progetti Capacitor
resources/            grafica, suoni, stringhe e dialoghi originali
*.c  *.h              sorgente C originale (riferimento per il porting)
```

Ogni funzione del C ha la sua corrispondente in TypeScript con lo stesso nome: dove
l'originale si fermava su `DialogBox()` o `MessageBox()`, qui c'è un `await`. I dettagli
sono in [`app/README.md`](app/README.md).

## Automazioni

- **Deploy web** — a ogni push compila `app/` e pubblica il sito su GitHub Pages
- **Native apps** — compila l'APK Android di debug e verifica la build iOS; su `main` pubblica l'APK nella release `v<versione>`

## Crediti

- **Andrea Bonomi, Emanuele Caccialanza, Daniele Gazzarri** — autori del Tabboz
  Simulator originale (1997-2000)
- **[andreax79/tabboz](https://github.com/andreax79/tabboz)** — sorgente originale e
  versione WebAssembly realizzata con [Novantotto](https://github.com/andreax79/novantotto),
  da cui questo repository è un fork
- **[Andrea Guglielmo](https://github.com/darkhim)** — autore della versione 2026:
  riscrittura in TypeScript, interfaccia ridisegnata per il touch, versione web/PWA,
  app iOS e Android, correzione dei bug storici
- **[98.css](https://github.com/jdan/98.css)** — lo stile Windows 98
- **[Capacitor](https://capacitorjs.com)** — il guscio per iOS e Android

> Il gioco contiene un linguaggio talvolta offensivo; ogni riferimento a persone e
> cose è puramente casuale. È satira degli anni '90 e va presa come tale.

## Licenza

[GNU GPL v3](LICENSE) o successiva, come l'originale.
