/**
 * Riscrive `dist/sw.js` con la lista vera dei file costruiti e la versione
 * di `package.json`. Da lanciare dopo ogni `vite build` (lo fa già `npm run
 * build`): i nomi dei bundle hanno l'hash e cambiano a ogni modifica.
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const radice = fileURLToPath(new URL('..', import.meta.url));
const dist = join(radice, 'dist');
const { version } = JSON.parse(readFileSync(join(radice, 'package.json'), 'utf8'));

/** Tutti i file di dist, tranne il service worker stesso. */
function elenca(cartella) {
  return readdirSync(cartella).flatMap((nome) => {
    const percorso = join(cartella, nome);
    return statSync(percorso).isDirectory() ? elenca(percorso) : [percorso];
  });
}

const file = elenca(dist)
  .map((percorso) => `./${relative(dist, percorso).split(/[\\/]/).join('/')}`)
  .filter((percorso) => percorso !== './sw.js')
  .sort();

// './' serve l'index anche quando l'indirizzo è la cartella nuda.
const precache = ['./', ...file.filter((percorso) => percorso !== './index.html')];

const sw = join(dist, 'sw.js');
const testo = readFileSync(sw, 'utf8')
  .replace("'__VERSIONE__'", JSON.stringify(version))
  .replace("const PRECACHE = ['./'];", `const PRECACHE = ${JSON.stringify(precache, null, 2)};`);

writeFileSync(sw, testo);
console.log(`sw.js: versione ${version}, ${precache.length} file nel precache`);
