/**
 * La fascia colorata in cima: dice che giorno è e in che momento della
 * giornata siamo. È il marchio dell'app, e cambia colore da sola.
 */
import type { ComponentChildren } from 'preact';
import { T } from '../i18n';
import { indirizzo } from '../rotte.ts';
import { Icona } from './Icona.tsx';

export type Momento = 'mattina' | 'giorno' | 'sera';

/** Mattina fino a mezzogiorno, giorno fino alle 18, poi sera. */
export function momentoDi(ora: number): Momento {
  if (ora < 12) return 'mattina';
  if (ora < 18) return 'giorno';
  return 'sera';
}

interface Props {
  titolo: string;
  momento?: Momento;
  sotto?: string;
  azione?: ComponentChildren;
}

export function Fascia({ titolo, momento, sotto, azione }: Props) {
  return (
    <header class="fascia">
      <div class="fascia__dentro">
        <div>
          {momento !== undefined && <p class="fascia__momento">{T.momenti[momento]}</p>}
          <h1 class="fascia__data">{titolo}</h1>
          {sotto !== undefined && <p class="fascia__sotto">{sotto}</p>}
        </div>
        {azione ?? (
          <a class="fascia__azione" href={indirizzo('impostazioni')} aria-label={T.nav.impostazioni}>
            <Icona nome="impostazioni" dimensione={20} />
          </a>
        )}
      </div>
    </header>
  );
}
