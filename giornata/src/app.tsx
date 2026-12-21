/**
 * Il guscio: fascia in cima (dentro ogni schermata), barra in basso, e la
 * schermata che corrisponde alla rotta. Niente router, niente provider: i
 * segnali sono già globali.
 */
import { Barra } from './componenti/Barra.tsx';
import { T } from './i18n';
import { rotta } from './rotte.ts';
import { aggiornamentoPronto, ricarica } from './aggiornamento.ts';
import { erroreSalvataggio, pronto } from './stato/negozio.ts';
import { Allenamento } from './schermate/Allenamento.tsx';
import { Cucina } from './schermate/Cucina.tsx';
import { Libreria } from './schermate/Libreria.tsx';
import { Impostazioni } from './schermate/Impostazioni.tsx';
import { Oggi } from './schermate/Oggi.tsx';
import { Pensieri } from './schermate/Pensieri.tsx';
import { Sessione } from './schermate/Sessione.tsx';
import { Settimana } from './schermate/Settimana.tsx';

export function App() {
  const { pagina, parametro } = rotta.value;

  if (!pronto.value) {
    return (
      <div class="app">
        <p class="vuoto">{T.stati.caricamento}</p>
      </div>
    );
  }

  // La sessione prende tutto lo schermo: niente barra, niente distrazioni.
  if (pagina === 'sessione') {
    return (
      <div class="app">
        <Sessione tipo={parametro} />
      </div>
    );
  }

  return (
    <div class="app">
      <a class="solo-lettori" href="#contenuto">
        {T.nav.saltaAlContenuto}
      </a>

      {pagina === 'oggi' && <Oggi />}
      {pagina === 'settimana' && <Settimana giorno={parametro} />}
      {pagina === 'cucina' && <Cucina />}
      {pagina === 'allenamento' && <Allenamento tipo={parametro} />}
      {pagina === 'pensieri' && <Pensieri />}
      {pagina === 'libreria' && <Libreria />}
      {pagina === 'impostazioni' && <Impostazioni />}

      <Barra />

      {erroreSalvataggio.value !== null && (
        <div class="avviso" role="alert">
          <p>{erroreSalvataggio.value}</p>
          <button class="btn btn--vuoto" type="button" onClick={() => (erroreSalvataggio.value = null)}>
            {T.stati.chiudi}
          </button>
        </div>
      )}

      {aggiornamentoPronto.value && (
        <div class="avviso" role="status">
          <p>{T.pwa.aggiornamentoTitolo}</p>
          <button class="btn btn--vuoto" type="button" onClick={ricarica}>
            {T.pwa.aggiornamentoAzione}
          </button>
          <button
            class="btn btn--vuoto"
            type="button"
            onClick={() => (aggiornamentoPronto.value = false)}
          >
            {T.pwa.aggiornamentoIgnora}
          </button>
        </div>
      )}
    </div>
  );
}
