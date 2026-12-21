/**
 * Interfaccia di persistenza: **non nomina nessuna tecnologia di storage**.
 *
 * Il resto dell'app parla solo con il negozio (`negozio.ts`), che a sua volta
 * parla solo con questa interfaccia. Passare a IndexedDB, o aggiungere una
 * sincronizzazione, vuol dire scrivere un nuovo `archivio-*.ts` e cambiare la
 * riga di export in fondo a questo file.
 */
import type { Esito } from '../dominio/esito.ts';
import type {
  Allenamento,
  Ingrediente,
  MenuStagionale,
  Pasto,
  Piatto,
  Progetto,
  ScelteGiorno,
  Sessione,
  Stagione,
} from '../dominio/tipi.ts';
import type { Opera } from '../dominio/opere.ts';
import type { Piano } from '../dominio/allenamenti.ts';
import type { Profilo } from '../dominio/nutrizione.ts';
import type { Spegnimenti } from '../dominio/menu.ts';
import { archivioLocale } from './archivio-locale.ts';

/** Tutto ciò che l'app ricorda fra un'apertura e l'altra. */
export interface Dati {
  tema: 'auto' | 'chiaro' | 'scuro';
  /** Stagione forzata a mano; `auto` segue il calendario. */
  stagione: Stagione | 'auto';
  pastiAttivi: readonly Pasto[];
  /** Ingrediente -> stagioni in cui è stato spento. */
  ingredientiSpenti: Spegnimenti;
  ingredientiPersonali: readonly Ingrediente[];
  piattiPersonali: readonly Piatto[];
  piattiEsclusi: readonly string[];
  /** Un menù per stagione, quello generato e messo da parte. */
  /**
   * I menù tenuti da parte, uno per settimana: la chiave è
   * `stagione:lunedì` (`inverno:2026-12-14`), così la settimana prossima ha
   * il suo e non sovrascrive questa.
   */
  menu: Record<string, MenuStagionale>;
  /** Scelte e spunte dei pasti, per data ISO. */
  scelte: Record<string, ScelteGiorno>;
  piano: Piano;
  sessioni: readonly Sessione[];
  /** Allenamenti ritoccati dal proprietario, per id. */
  allenamenti: Record<string, Allenamento>;
  progetti: readonly Progetto[];
  /** Libri, fumetti, film e serie: da leggere, da vedere, già finiti. */
  opere: readonly Opera[];
  /** Quale giro del pensiero del giorno si sta guardando, e di che giorno. */
  pensiero: { data: string; giro: number };
  /** Peso, altezza, età e attività: da qui escono calorie e macronutrienti. */
  profilo: Profilo;
}

export type Chiave = keyof Dati;

export interface Archivio {
  disponibile(): boolean;
  leggi<C extends Chiave>(chiave: C, predefinito: Dati[C]): Promise<Esito<Dati[C]>>;
  scrivi<C extends Chiave>(chiave: C, valore: Dati[C]): Promise<Esito<void>>;
  azzera(): Promise<Esito<void>>;
}

/** L'unica implementazione in uso. Si cambia qui, in una riga sola. */
export const archivio: Archivio = archivioLocale;
