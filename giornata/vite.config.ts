import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

/** La versione la dice `package.json`: un posto solo da aggiornare. */
const { version } = JSON.parse(readFileSync(new URL('package.json', import.meta.url), 'utf8')) as {
  version: string;
};

/**
 * Una sola pagina, rotte con l'hash (`#/settimana`).
 *
 * Perché l'hash e non la History API: l'app è un file statico su GitHub
 * Pages. Con le rotte "vere" ogni indirizzo profondo chiederebbe al server
 * un file che non esiste; con l'hash il server serve sempre `index.html` e
 * l'app funziona identica in locale, su Pages, su un dominio dedicato e
 * dentro la cache offline, senza una riga di configurazione.
 *
 * `base: './'`: tutti i riferimenti sono relativi, quindi la cartella di
 * pubblicazione può cambiare nome senza ricostruire.
 */
export default defineConfig({
  base: './',
  define: { __VERSIONE__: JSON.stringify(version) },
  plugins: [preact()],
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    sourcemap: false,
  },
  server: { port: 4321 },
});
