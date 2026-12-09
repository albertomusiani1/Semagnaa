/**
 * Testi dell'interfaccia. L'app è solo in italiano, ma nessun componente
 * contiene stringhe: stanno tutte in `it.json`, così si correggono senza
 * cercarle dentro il codice.
 */
import it from './it.json';

export type Testi = typeof it;
export const T: Testi = it;

/** Sostituisce i segnaposto: `interpola('{n} piatti', { n: 3 })`. */
export function interpola(modello: string, valori: Readonly<Record<string, string | number>>): string {
  return modello.replace(/\{(\w+)\}/g, (intero, chiave: string) => {
    const valore = valori[chiave];
    return valore === undefined ? intero : String(valore);
  });
}
