/**
 * Barra in basso: quattro voci. «Settimana» tiene il menù e la cucina,
 * «Allenamenti» tiene le schede e lo storico, perché una scheda si
 * sistema con calma, non mentre si guarda cosa si mangia.
 */
import { T } from '../i18n';
import { indirizzo, rotta } from '../rotte.ts';
import type { Pagina } from '../rotte.ts';
import { Icona } from './Icona.tsx';
import type { NomeIcona } from './Icona.tsx';

const VOCI: readonly { pagina: Pagina; etichetta: string; icona: NomeIcona }[] = [
  { pagina: 'oggi', etichetta: T.nav.oggi, icona: 'oggi' },
  { pagina: 'settimana', etichetta: T.nav.settimana, icona: 'settimana' },
  { pagina: 'allenamento', etichetta: T.nav.allenamenti, icona: 'manubrio' },
  { pagina: 'pensieri', etichetta: T.nav.pensieri, icona: 'pensieri' },
  { pagina: 'libreria', etichetta: T.nav.libreria, icona: 'libri' },
];

export function Barra() {
  const corrente = rotta.value.pagina;
  const attiva = (pagina: Pagina): boolean =>
    pagina === corrente ||
    (pagina === 'settimana' && corrente === 'cucina') ||
    (pagina === 'allenamento' && corrente === 'sessione');

  return (
    <nav class="barra" aria-label={T.nav.principale}>
      <ul class="barra__lista">
        {VOCI.map((voce) => (
          <li class="barra__voce" key={voce.pagina}>
            <a href={indirizzo(voce.pagina)} aria-current={attiva(voce.pagina) ? 'page' : undefined}>
              <Icona nome={voce.icona} dimensione={22} />
              <span>{voce.etichetta}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
