/**
 * Generatore pseudo-casuale deterministico (mulberry32).
 *
 * Serve a due cose: generare i menù in modo ripetibile (stesso seme, stesso
 * menù, così "rigenera" è una scelta e non una sorpresa a ogni apertura) e
 * pescare il pensiero del giorno sempre uguale dentro la stessa giornata.
 * Puro e testabile: nessuna dipendenza da `Math.random`.
 */
export function generatore(seme: number): () => number {
  let stato = seme >>> 0;
  return () => {
    stato = (stato + 0x6d2b79f5) >>> 0;
    let t = stato;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Seme stabile ricavato da una stringa (una data, il nome di una stagione). */
export function semeDa(testo: string): number {
  let valore = 2166136261;
  for (let i = 0; i < testo.length; i += 1) {
    valore ^= testo.charCodeAt(i);
    valore = Math.imul(valore, 16777619);
  }
  return valore >>> 0;
}

/** Copia mescolata, senza toccare l'originale. */
export function mescola<T>(elementi: readonly T[], casuale: () => number): T[] {
  const copia = [...elementi];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(casuale() * (i + 1));
    const a = copia[i] as T;
    const b = copia[j] as T;
    copia[i] = b;
    copia[j] = a;
  }
  return copia;
}

/** Un elemento a caso, o `undefined` se l'elenco è vuoto. */
export function pesca<T>(elementi: readonly T[], casuale: () => number): T | undefined {
  if (elementi.length === 0) return undefined;
  return elementi[Math.floor(casuale() * elementi.length)];
}
