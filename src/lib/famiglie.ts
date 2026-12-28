/**
 * Secondo livello delle ricette: l'ingrediente principale.
 *
 * Non è un campo nuovo della ricetta: si legge dai **tag** che hai già messo.
 * Una ricetta con il tag "pesce" (o "mare", "tonno"...) sta fra i primi di
 * pesce; una senza nessuno di questi tag finisce in "Altro", e per spostarla
 * basta aggiungere il tag. Nessuna magia che indovina dagli ingredienti: così
 * resta chiaro perché una ricetta sta dove sta.
 *
 * Modulo puro, testato: nessun DOM, nessuno storage, nessuna stringa di
 * interfaccia (le etichette stanno in `src/i18n`, chiave `famiglie`).
 */
import type { Ricetta } from './tipi.ts';

/**
 * Ordine di scelta **e** di visualizzazione. Una ricetta può avere più tag
 * ("pollo" e "vegetariano" insieme capita): vince il primo di questo elenco,
 * dal più specifico al più generico.
 */
export const FAMIGLIE = ['carne', 'pesce', 'uova-formaggi', 'verdure'] as const;
export type Famiglia = (typeof FAMIGLIE)[number];

/**
 * I tag che portano a ogni famiglia. Il **primo** è quello canonico: è
 * quello che l'editor propone fra i tag suggeriti.
 */
export const TAG_FAMIGLIA: Record<Famiglia, readonly string[]> = {
  carne: ['carne', 'manzo', 'vitello', 'maiale', 'pollo', 'tacchino', 'agnello', 'salumi', 'ragu'],
  pesce: ['pesce', 'mare', 'frutti di mare', 'crostacei', 'molluschi', 'tonno', 'salmone', 'baccala'],
  'uova-formaggi': ['uova', 'uovo', 'formaggi', 'formaggio'],
  verdure: ['verdure', 'verdura', 'ortaggi', 'legumi', 'vegetariano', 'vegano'],
};

/** Il tag da mettere per far finire una ricetta in quella famiglia. */
export function tagCanonico(famiglia: Famiglia): string {
  return TAG_FAMIGLIA[famiglia][0] ?? famiglia;
}

/**
 * La famiglia di una ricetta, o `null` se nessun tag la dice.
 * `normalizza` arriva da fuori (`testo.ts`) per non duplicare il confronto.
 */
export function famigliaDi(ricetta: Ricetta, normalizza: (testo: string) => string): Famiglia | null {
  const etichette = new Set(ricetta.tags.map((tag) => normalizza(tag)));
  for (const famiglia of FAMIGLIE) {
    if (TAG_FAMIGLIA[famiglia].some((tag) => etichette.has(normalizza(tag)))) return famiglia;
  }
  return null;
}

export interface GruppoFamiglia {
  /** `null` è il gruppo "Altro": ricette senza nessun tag di famiglia. */
  famiglia: Famiglia | null;
  quante: number;
}

/**
 * Quante ricette per famiglia, nell'ordine di `FAMIGLIE` e con "Altro" in
 * fondo. Le famiglie vuote non compaiono: i pulsanti li costruisce chi
 * chiama, e un pulsante da zero ricette è solo un tocco sprecato.
 */
export function contaPerFamiglia(
  ricette: readonly Ricetta[],
  normalizza: (testo: string) => string,
): GruppoFamiglia[] {
  const conta = new Map<Famiglia | null, number>();
  for (const ricetta of ricette) {
    const famiglia = famigliaDi(ricetta, normalizza);
    conta.set(famiglia, (conta.get(famiglia) ?? 0) + 1);
  }
  const gruppi: GruppoFamiglia[] = [];
  for (const famiglia of FAMIGLIE) {
    const quante = conta.get(famiglia) ?? 0;
    if (quante > 0) gruppi.push({ famiglia, quante });
  }
  const senza = conta.get(null) ?? 0;
  if (senza > 0) gruppi.push({ famiglia: null, quante: senza });
  return gruppi;
}

/** Le ricette di una famiglia; `null` prende quelle senza famiglia. */
export function diFamiglia(
  ricette: readonly Ricetta[],
  famiglia: Famiglia | null,
  normalizza: (testo: string) => string,
): Ricetta[] {
  return ricette.filter((ricetta) => famigliaDi(ricetta, normalizza) === famiglia);
}
