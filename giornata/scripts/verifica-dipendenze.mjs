/**
 * Due regole di casa, verificate invece che sperate:
 *  1. in `dist` non deve finire nessun indirizzo esterno (niente CDN,
 *     niente font scaricati, niente analytics). Gli unici link fuori sono i
 *     video degli esercizi, che però stanno nei dati e si aprono a mano.
 *  2. le dipendenze dirette restano poche e tutte di Preact.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const radice = fileURLToPath(new URL('..', import.meta.url));
const dist = join(radice, 'dist');

const AMMESSE = ['preact', '@preact/signals'];
const DOMINI_AMMESSI = [
  'www.w3.org', // i namespace SVG
  'www.youtube.com', // i video degli esercizi, aperti dall'utente
];

let errori = 0;

const { dependencies } = JSON.parse(readFileSync(join(radice, 'package.json'), 'utf8'));
for (const nome of Object.keys(dependencies)) {
  if (!AMMESSE.includes(nome)) {
    console.error(`dipendenza non prevista: ${nome}`);
    errori += 1;
  }
}

function elenca(cartella) {
  return readdirSync(cartella).flatMap((nome) => {
    const percorso = join(cartella, nome);
    return statSync(percorso).isDirectory() ? elenca(percorso) : [percorso];
  });
}

const TESTUALI = /\.(html|js|css|webmanifest|svg|json)$/;

for (const percorso of elenca(dist).filter((p) => TESTUALI.test(p))) {
  const testo = readFileSync(percorso, 'utf8');
  for (const trovato of testo.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) {
    const dominio = trovato[1].toLowerCase();
    if (!DOMINI_AMMESSI.includes(dominio)) {
      console.error(`${relative(radice, percorso)}: indirizzo esterno ${dominio}`);
      errori += 1;
    }
  }
}

if (errori > 0) {
  console.error(`\n${errori} problemi.`);
  process.exit(1);
}
console.log('Dipendenze e indirizzi: a posto.');
