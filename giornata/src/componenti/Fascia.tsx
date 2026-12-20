/**
 * L'intestazione: che giorno è, in che momento della giornata siamo e la
 * striscia dei sette giorni per saltare da un giorno all'altro.
 *
 * È compatta apposta: prima si mangiava mezzo schermo con un titolo
 * enorme. Il colore lo porta il momento — mattina, giorno, sera — in una
 * sottile barra, non in un fondone.
 */
import type { ComponentChildren } from 'preact';
import { T } from '../i18n';
import { indirizzo } from '../rotte.ts';
import { Icona } from './Icona.tsx';
import { GIORNI } from '../dominio/tipi.ts';
import type { Giorno } from '../dominio/tipi.ts';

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
  /** La striscia dei giorni: quale è oggi e quale si sta guardando. */
  /** `oggi` manca quando si guarda una settimana che non è questa. */
  giorni?: { oggi?: Giorno; scelto?: Giorno };
}

export function Fascia({ titolo, momento, sotto, azione, giorni }: Props) {
  return (
    <header class="fascia">
      <div class="fascia__dentro">
        <div class="fascia__testo">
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

      {giorni !== undefined && (
        <ul class="striscia" aria-label={T.settimana.titolo}>
          {GIORNI.map((giorno) => {
            const eOggi = giorno === giorni.oggi;
            const scelto = giorni.scelto === undefined ? eOggi : giorno === giorni.scelto;
            return (
              <li key={giorno}>
                <a
                  href={indirizzo('settimana', giorno)}
                  data-oggi={eOggi ? 'si' : 'no'}
                  aria-current={scelto ? 'date' : undefined}
                  aria-label={T.giorni[giorno]}
                >
                  <span class="striscia__lettera">{T.giorni[giorno].slice(0, 3)}</span>
                  <span class="striscia__punto" aria-hidden="true" />
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </header>
  );
}
