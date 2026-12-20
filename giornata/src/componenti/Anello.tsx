/**
 * L'anello di avanzamento: un cerchio che si riempie.
 *
 * È il modo in cui le app di alimentazione mostrano la giornata — un colpo
 * d'occhio invece di una tabella. Disegnato in SVG, senza librerie: due
 * cerchi e un `stroke-dasharray`.
 */
interface Props {
  /** Quanto è pieno, da 0 a 1 (oltre 1 si ferma pieno). */
  parte: number;
  /** Numero grande al centro. */
  valore: string;
  /** Riga piccola sotto il numero. */
  sotto?: string;
  /** Colore del tratto: una variabile CSS. */
  colore?: string;
  dimensione?: number;
}

export function Anello({ parte, valore, sotto, colore = 'var(--primario)', dimensione = 148 }: Props) {
  const raggio = 62;
  const giro = 2 * Math.PI * raggio;
  const pieno = Math.max(0, Math.min(1, parte));

  return (
    <div class="anello" style={`width:${dimensione}px;height:${dimensione}px`}>
      <svg viewBox="0 0 148 148" aria-hidden="true">
        <circle class="anello__fondo" cx="74" cy="74" r={raggio} />
        <circle
          class="anello__tratto"
          cx="74"
          cy="74"
          r={raggio}
          stroke={colore}
          stroke-dasharray={`${(giro * pieno).toFixed(1)} ${giro.toFixed(1)}`}
        />
      </svg>
      <div class="anello__centro">
        <strong>{valore}</strong>
        {sotto !== undefined && <span>{sotto}</span>}
      </div>
    </div>
  );
}
