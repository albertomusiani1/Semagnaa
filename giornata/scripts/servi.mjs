/** Server statico minimo per le verifiche: serve `dist` e basta. */
import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));

const TIPI = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

export function avviaServer(porta = 0) {
  const server = createServer((richiesta, risposta) => {
    const indirizzo = new URL(richiesta.url, 'http://localhost');
    let percorso = join(dist, normalize(decodeURIComponent(indirizzo.pathname)).replace(/^(\.\.[/\\])+/, ''));
    try {
      if (statSync(percorso).isDirectory()) percorso = join(percorso, 'index.html');
      const corpo = readFileSync(percorso);
      risposta.writeHead(200, { 'content-type': TIPI[extname(percorso)] ?? 'application/octet-stream' });
      risposta.end(corpo);
    } catch {
      risposta.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      risposta.end('non trovato');
    }
  });
  return new Promise((risolvi) => {
    server.listen(porta, '127.0.0.1', () => risolvi({ server, porta: server.address().port }));
  });
}
