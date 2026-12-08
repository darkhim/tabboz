// Copia le risorse originali (../resources) in public/assets e le stringhe in src/generated.
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, '..', '..', 'resources');
const dst = join(here, '..', 'public', 'assets');

rmSync(dst, { recursive: true, force: true });
for (const [dir, ext] of [['bitmaps', '.png'], ['icons', '.gif'], ['wavs', '.wav']]) {
  mkdirSync(join(dst, dir), { recursive: true });
  for (const f of readdirSync(join(src, dir))) {
    if (f.endsWith(ext)) cpSync(join(src, dir, f), join(dst, dir, f));
  }
}
cpSync(join(src, 'icons', 'ZARROSIM.ico'), join(dst, 'favicon.ico'));

// Stringhe -> modulo JSON importabile
const gen = join(here, '..', 'src', 'generated');
mkdirSync(gen, { recursive: true });
cpSync(join(src, 'strings', 'strings.json'), join(gen, 'strings.json'));

// Versione pubblicata: la pagina la rilegge per sapere se e' uscito un aggiornamento.
const { version } = JSON.parse(readFileSync(join(here, '..', 'package.json'), 'utf8'));
// `build` cambia a ogni pubblicazione: l'avviso di aggiornamento scatta anche
// quando il numero di versione resta lo stesso.
const build = (process.env.GITHUB_SHA ?? '').slice(0, 7) || Date.now().toString(36);
writeFileSync(join(here, '..', 'public', 'version.json'), JSON.stringify({ version, build }) + '\n');

console.log('assets sincronizzati');
