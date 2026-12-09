/**
 * `localStorage` si nomina in un file solo: `src/stato/archivio-locale.ts`.
 * Tutto il resto passa dall'interfaccia `Archivio`, così cambiare il posto
 * dove si salvano i dati resta una modifica di un file.
 *
 * Verifica anche che la chiave usata sia quella dell'app: su GitHub Pages
 * due app vivono sullo stesso dominio e si pesterebbero i piedi.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const radice = fileURLToPath(new URL('..', import.meta.url));
const src = join(radice, 'src');
const PERMESSO = join(src, 'stato', 'archivio-locale.ts');

function elenca(cartella) {
  return readdirSync(cartella).flatMap((nome) => {
    const percorso = join(cartella, nome);
    return statSync(percorso).isDirectory() ? elenca(percorso) : [percorso];
  });
}

let errori = 0;

for (const percorso of elenca(src).filter((p) => /\.(ts|tsx)$/.test(p))) {
  if (percorso === PERMESSO) continue;
  const testo = readFileSync(percorso, 'utf8');
  if (/\blocalStorage\b|\bsessionStorage\b/.test(testo)) {
    console.error(`${relative(radice, percorso)}: usa lo storage direttamente`);
    errori += 1;
  }
}

const archivio = readFileSync(PERMESSO, 'utf8');
if (!archivio.includes("'giornata:'")) {
  console.error('archivio-locale.ts: manca il prefisso giornata:');
  errori += 1;
}

if (errori > 0) process.exit(1);
console.log('Isolamento dei dati: a posto.');
