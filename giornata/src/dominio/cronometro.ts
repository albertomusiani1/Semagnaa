/**
 * Cronometro della sessione di allenamento. Modulo puro e testato: nessun
 * DOM, nessun `setInterval`.
 *
 * Regola d'oro, la stessa dei timer di Semagnaa: il tempo residuo si calcola
 * SEMPRE da istanti assoluti passati dal chiamante. Un contatore incrementato
 * a ogni tick sbaglierebbe appena il telefono blocca lo schermo, e durante un
 * HIIT il telefono sta in tasca.
 */
export type StatoCrono = 'fermo' | 'in-corso' | 'in-pausa' | 'finito';

export interface Crono {
  /** Durata del passo in secondi. 0 = passo a ripetizioni, senza tempo. */
  durataSec: number;
  /** Millisecondi residui congelati (fermo, in pausa o finito). */
  residuoMs: number;
  /** Istante (epoch ms) dell'ultimo avvio. */
  avviatoIl: number | null;
  stato: StatoCrono;
}

export function creaCrono(durataSec: number): Crono {
  return {
    durataSec,
    residuoMs: durataSec * 1000,
    avviatoIl: null,
    stato: durataSec > 0 ? 'fermo' : 'finito',
  };
}

export function residuo(crono: Crono, ora: number): number {
  if (crono.stato !== 'in-corso' || crono.avviatoIl === null) return Math.max(0, crono.residuoMs);
  return Math.max(0, crono.residuoMs - (ora - crono.avviatoIl));
}

export function avvia(crono: Crono, ora: number): Crono {
  if (crono.stato === 'in-corso' || crono.durataSec === 0) return crono;
  const rimasto = crono.stato === 'finito' ? crono.durataSec * 1000 : residuo(crono, ora);
  return { ...crono, residuoMs: rimasto, avviatoIl: ora, stato: 'in-corso' };
}

export function pausa(crono: Crono, ora: number): Crono {
  if (crono.stato !== 'in-corso') return crono;
  return { ...crono, residuoMs: residuo(crono, ora), avviatoIl: null, stato: 'in-pausa' };
}

export function commuta(crono: Crono, ora: number): Crono {
  return crono.stato === 'in-corso' ? pausa(crono, ora) : avvia(crono, ora);
}

export function azzera(crono: Crono): Crono {
  return creaCrono(crono.durataSec);
}

/** Da chiamare a ogni tick: segnala il passaggio a "finito" una volta sola. */
export function aggiorna(crono: Crono, ora: number): { crono: Crono; appenaFinito: boolean } {
  if (crono.stato !== 'in-corso') return { crono, appenaFinito: false };
  if (residuo(crono, ora) > 0) return { crono, appenaFinito: false };
  return { crono: { ...crono, residuoMs: 0, avviatoIl: null, stato: 'finito' }, appenaFinito: true };
}

/** Frazione già passata, da 0 a 1: serve alla barra di avanzamento. */
export function frazione(crono: Crono, ora: number): number {
  if (crono.durataSec === 0) return 0;
  const totale = crono.durataSec * 1000;
  return Math.min(1, Math.max(0, (totale - residuo(crono, ora)) / totale));
}
