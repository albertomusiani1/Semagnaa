/**
 * Pezzi di interfaccia ricorrenti, costruiti come nodi DOM.
 * Le stringhe arrivano da chi chiama: qui non ce n'è nessuna.
 */
import { el } from './dom.ts';

export function messaggioVuoto(titolo: string, aiuto?: string): HTMLDivElement {
  return el('div', { class: 'vuoto' }, [el('p', {}, [titolo]), aiuto === undefined ? null : el('p', {}, [aiuto])]);
}

export function pastiglia(testo: string, accento = false): HTMLSpanElement {
  return el('span', { class: accento ? 'pastiglia pastiglia--accento' : 'pastiglia' }, [testo]);
}

/** Bottone con una riga di testo, pronto per essere agganciato. */
export function bottone(
  testo: string,
  azione: () => void,
  classe = 'bottone bottone--secondario',
): HTMLButtonElement {
  const nodo = el('button', { type: 'button', class: classe }, [testo]);
  nodo.addEventListener('click', azione);
  return nodo;
}

/** Barra di avanzamento 0-100, senza testo dentro. */
export function barra(percentuale: number): HTMLDivElement {
  const dentro = el('div', {});
  dentro.style.width = `${Math.max(0, Math.min(100, percentuale))}%`;
  return el('div', { class: 'barra-avanzamento' }, [dentro]);
}
