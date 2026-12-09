/**
 * Pannello che sale dal basso: è la finestra di dialogo dell'app.
 * Si chiude toccando fuori o con Esc, e riporta il fuoco dove stava.
 */
import { useEffect, useRef } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { T } from '../i18n';
import { Icona } from './Icona.tsx';

interface Props {
  titolo: string;
  children: ComponentChildren;
  onChiudi: () => void;
}

export function Pannello({ titolo, children, onChiudi }: Props) {
  const foglio = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const precedente = document.activeElement as HTMLElement | null;
    foglio.current?.focus();
    const tasto = (evento: KeyboardEvent): void => {
      if (evento.key === 'Escape') onChiudi();
    };
    addEventListener('keydown', tasto);
    return () => {
      removeEventListener('keydown', tasto);
      precedente?.focus();
    };
  }, [onChiudi]);

  return (
    <div
      class="pannello"
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) onChiudi();
      }}
    >
      <div class="pannello__foglio" role="dialog" aria-modal="true" aria-label={titolo} tabIndex={-1} ref={foglio}>
        <div class="pannello__maniglia" />
        <div class="titolo-sezione">
          <h2>{titolo}</h2>
          <button class="btn btn--vuoto" type="button" onClick={onChiudi} aria-label={T.stati.chiudi}>
            <Icona nome="croce" dimensione={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
