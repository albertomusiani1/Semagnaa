/**
 * Che pasto è adesso, guardando l'orologio.
 *
 * Le fasce sono quelle della giornata vera, non una divisione in parti
 * uguali: la colazione copre tutta la mattina presto, lo spuntino è
 * un'ora sola, la cena si prende la sera. Il pasto della fascia in cui
 * siamo è quello che la home apre da solo.
 */
import { PASTI } from './tipi.ts';
import type { Pasto } from './tipi.ts';

export interface Fascia {
  pasto: Pasto;
  /** Ora di inizio compresa, ora di fine esclusa. */
  da: number;
  a: number;
}

export const FASCE: readonly Fascia[] = [
  { pasto: 'colazione', da: 8, a: 11 },
  { pasto: 'spuntino', da: 11, a: 12 },
  { pasto: 'pranzo', da: 12, a: 15 },
  { pasto: 'merenda', da: 15, a: 18 },
  { pasto: 'cena', da: 18, a: 24 },
];

/**
 * Il pasto della fascia corrente. Prima delle otto non c'è una fascia:
 * vale la colazione, che è comunque la prossima cosa che succede.
 */
export function pastoDiAdesso(ora: number): Pasto {
  const dentro = FASCE.find((fascia) => ora >= fascia.da && ora < fascia.a);
  return dentro?.pasto ?? 'colazione';
}

/**
 * L'allenamento: nel filo della giornata sta fra la merenda e la cena,
 * perché si allena prima di mangiare. Ha una fascia sua, che si accavalla
 * di un'ora con la merenda: alle 17 sono vere tutte e due.
 */
export const ALLENAMENTO = { da: 17, a: 20 } as const;

/** Vero se siamo nell'ora dell'allenamento. */
export function eOraAllenamento(ora: number): boolean {
  return ora >= ALLENAMENTO.da && ora < ALLENAMENTO.a;
}

/** La fascia di un pasto, per scriverla accanto al nome ("8-11"). */
export function fasciaDi(pasto: Pasto): Fascia | undefined {
  return FASCE.find((fascia) => fascia.pasto === pasto);
}

/** Vero se il pasto è già passato: serve a non riaprire la colazione a cena. */
export function giaPassato(pasto: Pasto, ora: number): boolean {
  const fascia = fasciaDi(pasto);
  return fascia !== undefined && ora >= fascia.a;
}

/** Controllo di coerenza: ogni pasto ha una fascia, le fasce non si accavallano. */
export function fasceCoerenti(): boolean {
  if (FASCE.length !== PASTI.length) return false;
  if (!PASTI.every((pasto) => FASCE.some((fascia) => fascia.pasto === pasto))) return false;
  return FASCE.every((fascia, indice) => {
    const prima = FASCE[indice - 1];
    return fascia.da < fascia.a && (prima === undefined || prima.a <= fascia.da);
  });
}
