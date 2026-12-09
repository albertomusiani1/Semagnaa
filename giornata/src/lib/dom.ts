/**
 * Micro-utilità DOM per le isole client: nessun framework, nessun virtual DOM.
 * Si costruiscono nodi, mai stringhe di HTML concatenate.
 */
type Attributi = Record<string, string | number | boolean | undefined>;
type Figlio = Node | string | number | null | undefined | false;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributi: Attributi = {},
  figli: Figlio[] = [],
): HTMLElementTagNameMap[K] {
  const nodo = document.createElement(tag);
  for (const [nome, valore] of Object.entries(attributi)) {
    if (valore === undefined || valore === false) continue;
    if (valore === true) nodo.setAttribute(nome, '');
    else nodo.setAttribute(nome, String(valore));
  }
  for (const figlio of figli) {
    if (figlio === null || figlio === undefined || figlio === false) continue;
    nodo.append(typeof figlio === 'string' || typeof figlio === 'number' ? String(figlio) : figlio);
  }
  return nodo;
}

export function svuota(nodo: Element): void {
  while (nodo.firstChild !== null) nodo.removeChild(nodo.firstChild);
}

export function trova<T extends Element = HTMLElement>(selettore: string, radice: ParentNode = document): T {
  const nodo = radice.querySelector<T>(selettore);
  if (nodo === null) throw new Error(`Elemento assente nel documento: ${selettore}`);
  return nodo;
}

export function cerca<T extends Element = HTMLElement>(selettore: string, radice: ParentNode = document): T | null {
  return radice.querySelector<T>(selettore);
}

export function tutti<T extends Element = HTMLElement>(selettore: string, radice: ParentNode = document): T[] {
  return [...radice.querySelectorAll<T>(selettore)];
}

/** Annuncio per i lettori di schermo e messaggio a schermo. */
export function annuncia(contenitore: HTMLElement, messaggio: string, tipo: 'ok' | 'errore' = 'ok'): void {
  contenitore.textContent = messaggio;
  contenitore.dataset['tipo'] = tipo;
  contenitore.hidden = messaggio === '';
}

/** Identificatore locale: nessuna dipendenza, nessuna collisione pratica. */
export function nuovoId(prefisso: string): string {
  const casuale = Math.random().toString(36).slice(2, 8);
  return `${prefisso}-${Date.now().toString(36)}-${casuale}`;
}
