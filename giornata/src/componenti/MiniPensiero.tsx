/**
 * Un pensiero dentro la sezione «A cosa pensare» della home: chiuso è una
 * riga, aperto mostra la nota e le cose da fare, spuntabili lì.
 */
import { useState } from 'preact/hooks';
import { T, interpola } from '../i18n';
import { indirizzo } from '../rotte.ts';
import { aperte, commutaVoce } from '../dominio/progetti.ts';
import type { Progetto } from '../dominio/tipi.ts';
import { oggi, salvaProgetto } from '../stato/negozio.ts';

export function MiniPensiero({ progetto, apertoDiPartenza = false }: { progetto: Progetto; apertoDiPartenza?: boolean }) {
  const [aperto, setAperto] = useState(apertoDiPartenza);
  const quante = aperte(progetto);

  return (
    <li class="mini" data-aperto={aperto ? 'si' : 'no'}>
      <button class="gruppo__apri" type="button" aria-expanded={aperto} onClick={() => setAperto(!aperto)}>
        <span class="mini__nome">
          {progetto.titolo}
          {progetto.periodo !== undefined && <span class="voce__sotto"> · {progetto.periodo}</span>}
        </span>
        <span class="micro">
          {progetto.voci.length === 0
            ? ''
            : quante === 0
              ? T.pensieri.tutteFatte
              : quante === 1
                ? T.pensieri.aperteUna
                : interpola(T.pensieri.aperte, { n: quante })}
        </span>
      </button>

      {aperto && (
        <div class="mini__corpo">
          {progetto.nota !== undefined && <p class="piccolo tenue">{progetto.nota}</p>}

          {progetto.voci.length === 0 ? (
            <p class="micro">{T.pensieri.nessunaRiga}</p>
          ) : (
            progetto.voci.map((voce) => (
              <div class="riga-voce" data-fatta={voce.fatta ? 'si' : 'no'} key={voce.id}>
                <label>
                  <input
                    type="checkbox"
                    checked={voce.fatta}
                    onChange={() => void salvaProgetto(commutaVoce(progetto, voce.id, oggi.value))}
                  />
                  <span>{voce.testo}</span>
                </label>
              </div>
            ))
          )}

          <a class="btn btn--vuoto" href={`${indirizzo('pensieri')}/${progetto.id}`}>
            {T.oggi.apri}
          </a>
        </div>
      )}
    </li>
  );
}
