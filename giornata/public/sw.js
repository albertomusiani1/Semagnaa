/**
 * Service worker scritto a mano: poche righe, nessuna libreria.
 *
 * Strategia: tutto quello che serve all'app (HTML, JS, CSS, icone) è nel
 * precache e si serve dalla cache; qualunque altra richiesta passa dalla
 * rete e, se la rete non c'è, cade sull'index. Non c'è nessun server a cui
 * chiedere dati, quindi non serve altro.
 *
 * `PRECACHE` è riscritto da `scripts/gen-precache.mjs` dopo ogni build: il
 * nome dei file ha l'hash, quindi la lista va rigenerata o l'app servirebbe
 * file vecchi.
 */
const VERSIONE = '__VERSIONE__';
const CACHE = `giornata-${VERSIONE}`;
const PRECACHE = ['./'];

self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)));
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    (async () => {
      const nomi = await caches.keys();
      // Si cancellano solo le cache di questa app: sullo stesso dominio
      // può vivere un'altra PWA, e non è affar suo.
      await Promise.all(
        nomi.filter((nome) => nome.startsWith('giornata-') && nome !== CACHE).map((nome) => caches.delete(nome)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (evento) => {
  if (evento.data && evento.data.tipo === 'salta-attesa') void self.skipWaiting();
});

self.addEventListener('fetch', (evento) => {
  const richiesta = evento.request;
  if (richiesta.method !== 'GET') return;

  const indirizzo = new URL(richiesta.url);
  if (indirizzo.origin !== location.origin) return;

  // La pagina si chiede prima alla rete: i file hanno l'hash nel nome, ma
  // l'indice no, e servendolo dalla cache l'app restava indietro di una
  // versione finché non si accettava l'avviso. Offline si ricade sulla
  // copia salvata, che è il motivo per cui sta lì.
  if (richiesta.mode === 'navigate') {
    evento.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        try {
          const risposta = await fetch(richiesta);
          if (risposta.ok) void cache.put('./', risposta.clone());
          return risposta;
        } catch (errore) {
          const salvata = await cache.match('./', { ignoreSearch: true });
          if (salvata) return salvata;
          throw errore;
        }
      })(),
    );
    return;
  }

  evento.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const salvata = await cache.match(richiesta, { ignoreSearch: true });
      if (salvata) return salvata;

      try {
        const risposta = await fetch(richiesta);
        if (risposta.ok && risposta.type === 'basic') void cache.put(richiesta, risposta.clone());
        return risposta;
      } catch (errore) {
        throw errore;
      }
    })(),
  );
});
