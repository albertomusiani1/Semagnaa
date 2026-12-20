/**
 * Il video di un esercizio, dentro l'app.
 *
 * Si guarda qui: niente salto a YouTube, niente app che si chiude a metà
 * sessione. Il player carica solo quando lo si apre (iframe montato al
 * momento), così la schermata resta leggera e offline non pesa.
 */
import { useState } from 'preact/hooks';
import { T } from '../i18n';
import { Icona } from './Icona.tsx';
import { incorporaYouTube } from '../dominio/video.ts';

interface Props {
  /** Indirizzo del video come lo ha messo il proprietario. */
  indirizzo: string;
  /** Nome dell'esercizio: finisce nell'etichetta del player. */
  nome: string;
  /** Aperto già all'arrivo (nella sessione conviene averlo sotto mano). */
  apertoDiPartenza?: boolean;
  /** Solo l'icona nel bottone: serve nelle righe strette della scheda. */
  compatto?: boolean;
}

export function Video({ indirizzo, nome, apertoDiPartenza = false, compatto = false }: Props) {
  const incorporato = incorporaYouTube(indirizzo);
  const [aperto, setAperto] = useState(apertoDiPartenza && incorporato !== undefined);

  // Link non di YouTube: resta il vecchio comportamento, si apre fuori.
  if (incorporato === undefined) {
    return (
      <a class="btn btn--vuoto" href={indirizzo} target="_blank" rel="noreferrer noopener">
        <Icona nome="video" dimensione={16} />
        {T.allenamenti.video}
      </a>
    );
  }

  return (
    <div class={aperto ? 'video video--aperto' : 'video'}>
      <button
        class={compatto ? 'btn btn--vuoto btn--tondo' : 'btn btn--vuoto'}
        type="button"
        aria-expanded={aperto}
        aria-label={compatto ? `${T.allenamenti.video}: ${nome}` : undefined}
        onClick={() => setAperto(!aperto)}
      >
        <Icona nome="video" dimensione={16} />
        {compatto ? '' : aperto ? T.allenamenti.chiudiVideo : T.allenamenti.video}
      </button>

      {aperto && (
        <div class="video__aperto">
          <div class="video__cornice">
            <iframe
              src={incorporato}
              title={`${T.allenamenti.video}: ${nome}`}
              loading="lazy"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>
          {/* Dentro un'anteprima incorporata YouTube non si lascia mostrare e
              resta un rettangolo bianco: il link di scorta c'è sempre. */}
          <a class="video__fuori" href={indirizzo} target="_blank" rel="noreferrer noopener">
            {T.allenamenti.apriFuori}
          </a>
        </div>
      )}
    </div>
  );
}
