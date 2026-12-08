# Tabboz Simulator — porting TypeScript (web, iOS, Android)

Riscrittura in TypeScript del Tabboz Simulator (1997-2000, Andrea Bonomi, Emanuele
Caccialanza, Daniele Gazzarri). La logica di gioco è portata funzione per funzione dal
sorgente C nella radice del repository; l'interfaccia è in stile Windows 98 ma
ridisegnata per schermi piccoli e touch.

![Finestra principale su iPhone](../docs/screenshots/principale.png)

Un solo codice sorgente produce:

- **sito web / PWA** installabile (`npm run build` → `dist/`)
- **app iOS / iPadOS e Android** tramite [Capacitor](https://capacitorjs.com), che
  impacchetta `dist/` in un progetto Xcode / Android Studio

## Sviluppo

```shell
cd app
npm install
npm run dev      # server di sviluppo
npm test         # test unitari
npm run build    # typecheck + build di produzione in dist/
```

`npm run assets` (eseguito da `dev` e `build`) copia grafica, suoni e stringhe originali
da `../resources` in `public/assets` e `src/generated`.

## App native

Servono un Mac con Xcode (iOS/iPadOS) e/o Android Studio (Android).

```shell
npx cap add ios        # una sola volta
npx cap add android    # una sola volta
npm run cap:sync       # build web + copia nei progetti nativi
npm run cap:ios        # apre Xcode
npm run cap:android    # apre Android Studio
```

L'identificativo dell'app (`appId` in `capacitor.config.ts`) è `io.github.darkhim.tabboz`.

## Struttura

| Percorso | Contenuto |
| --- | --- |
| `src/core/state.ts` | stato del gioco (`G`, stessi nomi delle variabili C) e salvataggio |
| `src/core/ui.ts` | finestre modali e `MessageBox` asincrona (sostituiscono Win16) |
| `src/core/util.ts` | `random`, `LoadString`, `MostraSoldi`, suoni, percorsi risorse |
| `src/game/*.ts` | un modulo per ogni file C: `tempo`, `eventi`, `scooter`, `scuola`, `lavoro`, `tipa`, `disco`, `vestiti`, `telefono`, `tabimg`, più `principale` e `altro` (da `zarrosim.c`), `salvataggi` e `bilancio` (bilancio, traguardi, guida e dizionario: novità 2026) |

Dove il C chiamava `DialogBox()` o `MessageBox()` (bloccanti), il TypeScript usa
`await`: l'ordine degli effetti resta quello originale. Dalla versione 2026.1 alcuni bug storici
sono corretti (vedi il README principale); le correzioni sono commentate nel codice.

## Licenza

GNU GPL v3 o successiva, come l'originale (vedi `../LICENSE`).
