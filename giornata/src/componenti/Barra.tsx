/**
 * Barra in basso: tre voci, non cinque. Dieta e allenamenti non sono
 * sezioni separate — stanno insieme dentro «Settimana», che è il modo in cui
 * le giornate si organizzano davvero.
 */
import { T } from '../i18n';
import { indirizzo, rotta } from '../rotte.ts';
import type { Pagina } from '../rotte.ts';
import { Icona } from './Icona.tsx';
import type { NomeIcona } from './Icona.tsx';

const VOCI: readonly { pagina: Pagina; etichetta: string; icona: NomeIcona }[] = [
  { pagina: 'oggi', etichetta: T.nav.oggi, icona: 'oggi' },
  { pagina: 'settimana', etichetta: T.nav.settimana, icona: 'settimana' },
  { pagina: 'pensieri', etichetta: T.nav.pensieri, icona: 'pensieri' },
];

export function Barra() {
  const corrente = rotta.value.pagina;
  const attiva = (pagina: Pagina): boolean =>
    pagina === corrente ||
    (pagina === 'settimana' && (corrente === 'cucina' || corrente === 'allenamento'));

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
