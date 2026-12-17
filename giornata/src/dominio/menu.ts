/**
 * Generazione dei menù stagionali. Modulo puro e testato: nessun DOM,
 * nessuno storage, nessuna stringa di interfaccia.
 *
 * Il percorso è quello deciso con il proprietario:
 *   1. catalogo ingredienti con le stagioni (si toglie quello che non piace);
 *   2. un piatto è disponibile in una stagione solo se **tutti** i suoi
 *      ingredienti sono attivi in quella stagione;
 *   3. solo allora si genera il menù della stagione.
 *
 * I menù sono linee guida, non prescrizioni: per ogni pasto ci sono sempre
 * delle alternative già pronte da scegliere al volo.
 */
import { FAMIGLIE, GIORNI, PASTI } from './tipi.ts';
import type {
  Famiglia,
  GiornoMenu,
  Ingrediente,
  MenuStagionale,
  Pasto,
  Piatto,
  Stagione,
  VoceMenu,
} from './tipi.ts';
import { generatore, semeDa } from './casuale.ts';
import { kcalDa } from './nutrizione.ts';

/** Quante alternative si tengono pronte per ogni pasto. */
export const ALTERNATIVE = 4;

/** Ingredienti spenti dal proprietario: id -> stagioni in cui NON si usa. */
export type Spegnimenti = Readonly<Record<string, readonly Stagione[]>>;

/** Un ingrediente è attivo in una stagione se la prevede e non è spento. */
export function ingredienteAttivo(
  ingrediente: Ingrediente,
  stagione: Stagione,
  spenti: Spegnimenti,
): boolean {
  if (!ingrediente.stagioni.includes(stagione)) return false;
  return !(spenti[ingrediente.id] ?? []).includes(stagione);
}

/** Gli id degli ingredienti utilizzabili in una stagione. */
export function ingredientiAttivi(
  ingredienti: readonly Ingrediente[],
  stagione: Stagione,
  spenti: Spegnimenti,
): Set<string> {
  const attivi = new Set<string>();
  for (const ingrediente of ingredienti) {
    if (ingredienteAttivo(ingrediente, stagione, spenti)) attivi.add(ingrediente.id);
  }
  return attivi;
}

/** Un piatto sta in stagione se ha tutti gli ingredienti attivi. */
export function piattoDisponibile(piatto: Piatto, attivi: ReadonlySet<string>): boolean {
  return piatto.ingredienti.every((id) => attivi.has(id));
}

export function piattiDiStagione(
  piatti: readonly Piatto[],
  attivi: ReadonlySet<string>,
  esclusi: readonly string[] = [],
): Piatto[] {
  const fuori = new Set(esclusi);
  return piatti.filter((piatto) => !fuori.has(piatto.id) && piattoDisponibile(piatto, attivi));
}

/* --- Equilibrio ----------------------------------------------------------- */

/**
 * Tetti settimanali per famiglia su pranzo e cena (14 piatti in tutto).
 * Non sono regole mediche: servono a non trovarsi tonno sei volte.
 */
const TETTI: Readonly<Record<Famiglia, number>> = {
  pesce: 5,
  carne: 4,
  vegetale: 8,
  uova: 3,
  latticino: 4,
  dolce: 14,
  misto: 14,
};

interface Stato {
  /** Quante volte è già uscita ogni famiglia nei piatti principali. */
  famiglie: Record<Famiglia, number>;
  /** Ultimo indice di slot in cui è uscito un piatto: id -> posizione. */
  ultimoUso: Map<string, number>;
  /** Piatti già usati a pranzo o a cena: nella settimana non tornano. */
  principaliUsati: Set<string>;
}

function statoVuoto(): Stato {
  const famiglie = Object.fromEntries(FAMIGLIE.map((f) => [f, 0])) as Record<Famiglia, number>;
  return { famiglie, ultimoUso: new Map(), principaliUsati: new Set() };
}

const PRINCIPALI: readonly Pasto[] = ['pranzo', 'cena'];

/**
 * Punteggio di un candidato: più basso è, meglio sta in questo slot.
 * Conta la distanza dall'ultima volta, l'uso della famiglia e un pizzico di
 * caso, così due generazioni con semi diversi non danno lo stesso menù.
 */
function punteggio(
  piatto: Piatto,
  slot: number,
  pasto: Pasto,
  stato: Stato,
  casuale: () => number,
  obiettivoKcal?: number,
): number {
  const ultimo = stato.ultimoUso.get(piatto.id);
  const distanza = ultimo === undefined ? 99 : slot - ultimo;
  // Ripetere lo stesso piatto a distanza ravvicinata costa carissimo.
  const penaleRipetizione = distanza >= 10 ? 0 : (10 - distanza) * 6;
  const usi = stato.famiglie[piatto.famiglia];
  const tetto = TETTI[piatto.famiglia];
  const principale = PRINCIPALI.includes(pasto);
  const penaleFamiglia = principale ? usi * 3 + (usi >= tetto ? 40 : 0) : 0;
  // Se il pasto ha un obiettivo calorico, i piatti che ci vanno vicino
  // partono avvantaggiati: cento calorie di scarto pesano come otto punti,
  // abbastanza per spostare la scelta ma non per azzerare la varietà.
  const penaleKcal =
    obiettivoKcal === undefined || piatto.valori === undefined
      ? 0
      : Math.abs(kcalDa(piatto.valori) - obiettivoKcal) / 12;
  return penaleRipetizione + penaleFamiglia + penaleKcal + casuale() * 4;
}

function scegli(
  candidati: readonly Piatto[],
  slot: number,
  pasto: Pasto,
  stato: Stato,
  casuale: () => number,
  obiettivoKcal?: number,
): Piatto[] {
  return [...candidati]
    .map((piatto) => ({
      piatto,
      voto: punteggio(piatto, slot, pasto, stato, casuale, obiettivoKcal),
    }))
    .sort((a, b) => a.voto - b.voto || a.piatto.nome.localeCompare(b.piatto.nome, 'it'))
    .map((v) => v.piatto);
}

/* --- Generazione ---------------------------------------------------------- */

export interface OpzioniMenu {
  /** Pasti da riempire: si possono spegnere spuntino e merenda. */
  pasti?: readonly Pasto[];
  /** Piatti che il proprietario non vuole vedere. */
  piattiEsclusi?: readonly string[];
  /** Data di generazione, per lo storico. */
  adesso?: string;
  /**
   * Calorie da centrare per pasto: a parità di varietà si preferisce il
   * piatto che ci va più vicino. Senza obiettivi il menù resta come prima.
   */
  obiettiviKcal?: Readonly<Partial<Record<Pasto, number>>>;
}

/**
 * Costruisce il menù di una stagione: sette giorni, i pasti richiesti,
 * un piatto proposto e fino a `ALTERNATIVE` alternative per ogni casella.
 * Deterministico: stesso seme e stessi ingredienti -> stesso menù.
 */
export function generaMenu(
  piatti: readonly Piatto[],
  ingredienti: readonly Ingrediente[],
  stagione: Stagione,
  seme: number,
  opzioni: OpzioniMenu = {},
  spenti: Spegnimenti = {},
): MenuStagionale {
  const pasti = opzioni.pasti ?? PASTI;
  const attivi = ingredientiAttivi(ingredienti, stagione, spenti);
  const disponibili = piattiDiStagione(piatti, attivi, opzioni.piattiEsclusi ?? []);
  const casuale = generatore(seme);
  const stato = statoVuoto();

  const giorni: GiornoMenu[] = [];
  let slot = 0;

  for (const giorno of GIORNI) {
    const voci: VoceMenu[] = [];
    // Le famiglie già usate oggi a pranzo: la cena cambia registro.
    const oggi = new Set<Famiglia>();

    for (const pasto of PASTI) {
      if (!pasti.includes(pasto)) continue;
      slot += 1;
      const candidati = disponibili.filter((piatto) => piatto.pasti.includes(pasto));
      if (candidati.length === 0) continue;

      const principale = PRINCIPALI.includes(pasto);
      // A pranzo e a cena: mai lo stesso piatto due volte nella settimana e,
      // nello stesso giorno, mai due volte la stessa famiglia. Se il catalogo
      // è troppo corto per rispettarlo, si allenta invece di lasciare il buco.
      const mai = principale ? candidati.filter((c) => !stato.principaliUsati.has(c.id)) : candidati;
      const base = mai.length > 0 ? mai : candidati;
      const preferiti = principale ? base.filter((c) => !oggi.has(c.famiglia)) : base;
      const ordinati = scegli(
        preferiti.length > 0 ? preferiti : base,
        slot,
        pasto,
        stato,
        casuale,
        opzioni.obiettiviKcal?.[pasto],
      );
      const scelto = ordinati[0];
      if (scelto === undefined) continue;

      stato.ultimoUso.set(scelto.id, slot);
      if (principale) {
        stato.famiglie[scelto.famiglia] += 1;
        stato.principaliUsati.add(scelto.id);
        oggi.add(scelto.famiglia);
      }

      voci.push({
        pasto,
        piattoId: scelto.id,
        alternative: ordinati.slice(1, 1 + ALTERNATIVE).map((piatto) => piatto.id),
      });
    }

    giorni.push({ giorno, voci });
  }

  return {
    stagione,
    seme,
    generatoIl: opzioni.adesso ?? '',
    giorni,
  };
}

/** Seme nuovo a ogni "rigenera": la stagione resta, il menù cambia. */
export function semeNuovo(stagione: Stagione, quando: string): number {
  return semeDa(`${stagione}:${quando}:${Math.floor(Math.random() * 1_000_000)}`);
}

/** Le voci di un giorno preciso dentro un menù già generato. */
export function vociDelGiorno(menu: MenuStagionale, giorno: string): readonly VoceMenu[] {
  return menu.giorni.find((g) => g.giorno === giorno)?.voci ?? [];
}

/** Quanti piatti sono disponibili in una stagione, pasto per pasto. */
export function copertura(
  piatti: readonly Piatto[],
  ingredienti: readonly Ingrediente[],
  stagione: Stagione,
  spenti: Spegnimenti = {},
): Record<Pasto, number> {
  const attivi = ingredientiAttivi(ingredienti, stagione, spenti);
  const disponibili = piattiDiStagione(piatti, attivi);
  const conteggio = Object.fromEntries(PASTI.map((pasto) => [pasto, 0])) as Record<Pasto, number>;
  for (const piatto of disponibili) {
    for (const pasto of piatto.pasti) conteggio[pasto] += 1;
  }
  return conteggio;
}
