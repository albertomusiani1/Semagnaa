/**
 * La lista dei piatti di una settimana, da portarsi dietro.
 *
 * Non è la lista della spesa degli ingredienti: sono i piatti, quelli che
 * tornano più volte contati una volta sola con il «×2» accanto. Modulo puro:
 * nessun DOM, nessuno storage, nessun testo dell'interfaccia.
 */
import { PASTI } from './tipi.ts';
import type { MenuStagionale, Pasto, Piatto } from './tipi.ts';

export interface VoceLista {
  piatto: Piatto;
  /** Quante volte quel piatto torna nella settimana. */
  quante: number;
  /** Il primo pasto in cui compare: serve solo a tenere un ordine sensato. */
  pasto: Pasto;
}

/**
 * I piatti della settimana senza ripetizioni, in ordine di pasto e poi di
 * nome. Un piatto che manca dal catalogo viene saltato: la lista serve a
 * leggere nomi, non a segnalare buchi.
 */
export function listaPiatti(
  menu: MenuStagionale,
  catalogo: ReadonlyMap<string, Piatto>,
): readonly VoceLista[] {
  const indice = new Map<string, VoceLista>();
  for (const giorno of menu.giorni) {
    for (const voce of giorno.voci) {
      const piatto = catalogo.get(voce.piattoId);
      if (piatto === undefined) continue;
      const gia = indice.get(piatto.id);
      if (gia === undefined) indice.set(piatto.id, { piatto, quante: 1, pasto: voce.pasto });
      else gia.quante += 1;
    }
  }
  return [...indice.values()].sort(
    (a, b) =>
      PASTI.indexOf(a.pasto) - PASTI.indexOf(b.pasto) ||
      a.piatto.nome.localeCompare(b.piatto.nome, 'it'),
  );
}
