/**
 * Rotte con l'hash, scritte a mano: un segnale con la rotta corrente e una
 * funzione per cambiarla. Niente libreria di routing per sette schermate.
 *
 * Forma: `#/settimana`, `#/allenamento/hiit`. Il pezzo dopo lo slash è il
 * parametro, quando serve.
 */
import { signal } from '@preact/signals';

export type Pagina =
  | 'oggi'
  | 'settimana'
  | 'cucina'
  | 'allenamento'
  | 'sessione'
  | 'pensieri'
  | 'libreria'
  | 'impostazioni';

export interface Rotta {
  pagina: Pagina;
  parametro: string;
}

const PAGINE: readonly Pagina[] = [
  'oggi',
  'settimana',
  'cucina',
  'allenamento',
  'sessione',
  'pensieri',
  'libreria',
  'impostazioni',
];

export function leggiRotta(hash: string = location.hash): Rotta {
  const pezzi = hash.replace(/^#\/?/, '').split('/');
  const prima = pezzi[0] ?? '';
  const pagina = PAGINE.find((p) => p === prima) ?? 'oggi';
  return { pagina, parametro: pezzi[1] ?? '' };
}

export const rotta = signal<Rotta>(leggiRotta());

export function vaiA(pagina: Pagina, parametro = ''): void {
  location.hash = parametro === '' ? `#/${pagina}` : `#/${pagina}/${parametro}`;
}

export function indirizzo(pagina: Pagina, parametro = ''): string {
  return parametro === '' ? `#/${pagina}` : `#/${pagina}/${parametro}`;
}

/** Da chiamare una volta all'avvio. */
export function ascoltaRotte(): void {
  addEventListener('hashchange', () => {
    rotta.value = leggiRotta();
    scrollTo({ top: 0 });
  });
}
