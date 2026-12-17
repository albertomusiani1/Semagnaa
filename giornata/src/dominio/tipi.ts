/**
 * Fonte di verità unica del modello dati.
 *
 * Gli elenchi `as const` qui sotto sono usati da catalogo, generatore dei
 * menù, pagine e `src/i18n/it.json` (le chiavi delle etichette devono
 * coincidere con questi valori). Aggiungere un valore in un solo punto: qui.
 */

/* --- Tempo ---------------------------------------------------------------- */

export const STAGIONI = ['primavera', 'estate', 'autunno', 'inverno'] as const;
export type Stagione = (typeof STAGIONI)[number];

export const GIORNI = [
  'lunedi',
  'martedi',
  'mercoledi',
  'giovedi',
  'venerdi',
  'sabato',
  'domenica',
] as const;
export type Giorno = (typeof GIORNI)[number];

/* --- Dieta ---------------------------------------------------------------- */

export const PASTI = ['colazione', 'spuntino', 'pranzo', 'merenda', 'cena'] as const;
export type Pasto = (typeof PASTI)[number];

/** A cosa serve l'ingrediente nel piatto: guida l'equilibrio del menù. */
export const RUOLI = ['proteina', 'carboidrato', 'verdura', 'frutta', 'grasso', 'condimento'] as const;
export type Ruolo = (typeof RUOLI)[number];

/** Famiglia della proteina principale: serve a non ripetere tonno tre volte. */
export const FAMIGLIE = ['pesce', 'carne', 'vegetale', 'uova', 'latticino', 'dolce', 'misto'] as const;
export type Famiglia = (typeof FAMIGLIE)[number];

export interface Ingrediente {
  id: string;
  nome: string;
  ruolo: Ruolo;
  /** Stagioni in cui ha senso: il proprietario le modifica dall'app. */
  stagioni: readonly Stagione[];
  /** Vero per gli ingredienti scritti a mano dal proprietario. */
  personale?: boolean;
}

/**
 * Valori di una porzione tipica, in grammi. Le calorie non si scrivono:
 * si calcolano dai macronutrienti (4/4/9), così non possono essere in
 * disaccordo con loro.
 */
/** I tre macronutrienti: da questi escono le calorie. */
export interface Macro {
  proteine: number;
  carboidrati: number;
  grassi: number;
}

export interface Valori extends Macro {
  /** Grammi di fibra: calcolata dagli ingredienti, vedi `fibra.ts`. */
  fibra: number;
}

export interface Piatto {
  id: string;
  nome: string;
  /** In quali pasti può comparire. */
  pasti: readonly Pasto[];
  /** Ingredienti del catalogo: se uno è spento, il piatto sparisce. */
  ingredienti: readonly string[];
  famiglia: Famiglia;
  /** Nota breve: "con pane", "sostituisci con quello che hai". */
  nota?: string;
  /** Valori di una porzione tipica: servono solo come ordine di grandezza. */
  valori?: Valori;
  /** Vero se si può cucinare prima e tenere in frigo (meal prep). */
  anticipo?: boolean;
  personale?: boolean;
}

/** Una casella del menù: il piatto scelto e le alternative pronte. */
export interface VoceMenu {
  pasto: Pasto;
  piattoId: string;
  alternative: readonly string[];
}

export interface GiornoMenu {
  giorno: Giorno;
  voci: readonly VoceMenu[];
}

export interface MenuStagionale {
  stagione: Stagione;
  /** Seme usato per generarlo: rigenerando con lo stesso seme torna uguale. */
  seme: number;
  generatoIl: string;
  giorni: readonly GiornoMenu[];
}

/** Scelte e spunte di una giornata precisa (chiave: data ISO `2026-12-09`). */
export interface ScelteGiorno {
  /** Pasto -> piatto scelto, se diverso da quello proposto dal menù. */
  scelti: Partial<Record<Pasto, string>>;
  /** Pasti spuntati come fatti. */
  fatti: readonly Pasto[];
}

/* --- Allenamento ---------------------------------------------------------- */

export const TIPI_ALLENAMENTO = ['classico', 'animal', 'hiit', 'corsa'] as const;
export type TipoAllenamento = (typeof TIPI_ALLENAMENTO)[number];

/** Cosa può esserci in un giorno della settimana. */
export const IMPEGNI = [...TIPI_ALLENAMENTO, 'basket', 'riposo'] as const;
export type Impegno = (typeof IMPEGNI)[number];

export interface Esercizio {
  id: string;
  nome: string;
  /** Link al video dimostrativo: si apre fuori dall'app, in un'altra scheda. */
  video?: string;
  /** A tempo (secondi) oppure a ripetizioni: uno dei due, non entrambi. */
  durataSec?: number;
  ripetizioni?: number;
  /** Per lato, quando l'esercizio è asimmetrico. */
  perLato?: boolean;
  riposoSec: number;
  nota?: string;
}

export interface Blocco {
  id: string;
  nome: string;
  giri: number;
  riposoTraGiriSec: number;
  esercizi: readonly Esercizio[];
}

export interface Allenamento {
  id: TipoAllenamento;
  nome: string;
  sottotitolo: string;
  /** Se presente, l'allenamento si propone solo in queste stagioni. */
  soloStagioni?: readonly Stagione[];
  blocchi: readonly Blocco[];
}

/** Una sessione portata a casa, per lo storico. */
export interface Sessione {
  /** Data ISO `2026-12-09`. */
  data: string;
  impegno: Impegno;
  /** Minuti effettivi, quando la sessione è stata guidata dall'app. */
  minuti?: number;
  nota?: string;
}

/* --- Cose a cui pensare --------------------------------------------------- */

export interface Voce {
  id: string;
  testo: string;
  fatta: boolean;
}

export interface Progetto {
  id: string;
  titolo: string;
  /** Quando ci si deve pensare: "marzo", "prima di Natale", libero. */
  periodo?: string;
  nota?: string;
  /** Se vero può uscire nella home come "a cosa potresti pensare". */
  pensiero: boolean;
  archiviato: boolean;
  voci: readonly Voce[];
  creatoIl: string;
  aggiornatoIl: string;
}
