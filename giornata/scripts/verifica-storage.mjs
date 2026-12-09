/**
 * Verifica del vincolo architetturale: `localStorage` si può nominare solo
 * in `src/lib/archivio-locale.ts`. Tutto il resto passa dall'interfaccia
 * `Archivio`, così cambiare tecnologia di persistenza resta un file solo.
 *
 * Uso: node scripts/verifica-storage.mjs
 */
import { readdir, readFile } from 'node:fs/promises';
import { join, posix, sep } from 'node:path';

const AMMESSO = 'src/lib/archivio-locale.ts';
const ESTENSIONI = ['.ts', '.astro', '.js', '.mjs'];

async function elencaFile(cartella) {
  const voci = await readdir(cartella, { withFileTypes: true });
  const file = [];
  for (const voce of voci) {
    const percorso = join(cartella, voce.name);
    if (voce.isDirectory()) file.push(...(await elencaFile(percorso)));
    else if (ESTENSIONI.some((e) => voce.name.endsWith(e))) file.push(percorso);
  }
  return file;
}

let problemi = 0;
for (const percorso of await elencaFile('src')) {
  const normalizzato = percorso.split(sep).join(posix.sep);
  if (normalizzato === AMMESSO) continue;
  const contenuto = await readFile(percorso, 'utf8');
  if (/\blocalStorage\b|\bsessionStorage\b/.test(contenuto)) {
    console.error(`Storage nominato fuori dall'archivio: ${normalizzato}`);
    problemi += 1;
  }
}

if (problemi > 0) {
  console.error(`\n${problemi} file parlano con lo storage senza passare da Archivio.`);
  process.exit(1);
}
console.log(`Solo ${AMMESSO} nomina lo storage: vincolo rispettato.`);
