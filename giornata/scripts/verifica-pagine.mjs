/**
 * I file che l'app pubblicata deve servire davvero: l'index, il manifest,
 * il service worker e le icone. L'app è una pagina sola, quindi le "pagine"
 * sono le rotte con l'hash e si verificano in `verifica-flussi.mjs`.
 */
import { avviaServer } from './servi.mjs';

const ATTESI = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/sw.js',
  '/icone/giornata.svg',
  '/icone/icona-180.png',
  '/icone/icona-192.png',
  '/icone/icona-512.png',
  '/icone/icona-maskable.png',
];

const { server, porta } = await avviaServer();
let errori = 0;

for (const percorso of ATTESI) {
  const risposta = await fetch(`http://127.0.0.1:${porta}${percorso}`);
  const segno = risposta.ok ? '✓' : '✗';
  console.log(`${segno} ${percorso} — ${risposta.status}`);
  if (!risposta.ok) errori += 1;
}

server.close();
if (errori > 0) process.exit(1);
console.log(`\n${ATTESI.length} file serviti.`);
