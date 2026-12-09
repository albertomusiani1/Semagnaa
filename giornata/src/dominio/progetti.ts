/**
 * Cose a cui pensare: progetti con dentro un elenco di voci da spuntare
 * ("viaggio di marzo", "regali di Natale"). Modulo puro e testato.
 *
 * Il principio: nessuna scadenza, nessuna notifica, nessun senso di colpa.
 * Si apre, si spunta quello che si è fatto, si chiude.
 */
import type { Progetto, Voce } from './tipi.ts';
import { generatore, pesca, semeDa } from './casuale.ts';

/** Quante voci restano aperte. */
export function aperte(progetto: Progetto): number {
  return progetto.voci.filter((voce) => !voce.fatta).length;
}

export function completato(progetto: Progetto): boolean {
  return progetto.voci.length > 0 && progetto.voci.every((voce) => voce.fatta);
}

/** Percentuale fatta, per la barretta di avanzamento. 0 se non c'è nulla. */
export function avanzamento(progetto: Progetto): number {
  if (progetto.voci.length === 0) return 0;
  const fatte = progetto.voci.filter((voce) => voce.fatta).length;
  return Math.round((fatte / progetto.voci.length) * 100);
}

/**
 * Ordine dell'elenco: prima i vivi, poi gli archiviati; dentro, prima quelli
 * con più cose aperte, poi i più aggiornati di recente.
 */
export function ordinaProgetti(progetti: readonly Progetto[]): Progetto[] {
  return [...progetti].sort(
    (a, b) =>
      Number(a.archiviato) - Number(b.archiviato) ||
      Number(completato(a)) - Number(completato(b)) ||
      b.aggiornatoIl.localeCompare(a.aggiornatoIl) ||
      a.titolo.localeCompare(b.titolo, 'it'),
  );
}

export function commutaVoce(progetto: Progetto, idVoce: string, quando: string): Progetto {
  const voci: Voce[] = progetto.voci.map((voce) =>
    voce.id === idVoce ? { ...voce, fatta: !voce.fatta } : { ...voce },
  );
  return { ...progetto, voci, aggiornatoIl: quando };
}

export function aggiungiVoce(progetto: Progetto, voce: Voce, quando: string): Progetto {
  return { ...progetto, voci: [...progetto.voci, voce], aggiornatoIl: quando };
}

export function rimuoviVoce(progetto: Progetto, idVoce: string, quando: string): Progetto {
  return { ...progetto, voci: progetto.voci.filter((voce) => voce.id !== idVoce), aggiornatoIl: quando };
}

/* --- Pensiero del giorno -------------------------------------------------- */

/**
 * I progetti che possono uscire nella home: vivi, segnati come «cosa a cui
 * pensare» e non finiti. Uno senza righe dentro vale: «dove andare a marzo»
 * è proprio una cosa a cui pensare prima ancora di avere una lista.
 */
export function candidatiPensiero(progetti: readonly Progetto[]): Progetto[] {
  return progetti
    .filter((progetto) => !progetto.archiviato && progetto.pensiero && !completato(progetto))
    .sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * Il pensiero del giorno: pescato a caso, ma stabile dentro la giornata
 * (stessa data, stesso pensiero) finché non si chiede di cambiarlo.
 * `giro` lo fa cambiare senza toccare la data: è il bottone "un'altra cosa".
 */
export function pensieroDelGiorno(
  progetti: readonly Progetto[],
  data: string,
  giro = 0,
): Progetto | undefined {
  const candidati = candidatiPensiero(progetti);
  if (candidati.length === 0) return undefined;
  const casuale = generatore(semeDa(`${data}#${giro}`));
  return pesca(candidati, casuale);
}

/** Una voce aperta del progetto, anch'essa stabile nella giornata. */
export function voceDelGiorno(progetto: Progetto, data: string, giro = 0): Voce | undefined {
  const candidate = progetto.voci.filter((voce) => !voce.fatta);
  if (candidate.length === 0) return undefined;
  const casuale = generatore(semeDa(`${data}#${giro}#${progetto.id}`));
  return pesca(candidate, casuale);
}
