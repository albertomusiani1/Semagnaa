/**
 * Interfaccia di persistenza: **non nomina nessuna tecnologia di storage**.
 *
 * Il resto dell'app importa solo questo file. Passare a IndexedDB, o a una
 * sincronizzazione futura, significa scrivere un nuovo `archivio-*.ts` e
 * cambiare la riga di export in fondo: nessuna pagina va toccata.
 */
import type { Esito } from './esito.ts';
import type { Allenamento, Ingrediente, MenuStagionale, Piatto, Progetto, ScelteGiorno, Sessione, Stagione, Pasto } from './tipi.ts';
import type { Piano } from './allenamenti.ts';
import type { Spegnimenti } from './menu.ts';
import { archivioLocale } from './archivio-locale.ts';

/** Stato dell'app: valori singoli, non collezioni. */
export interface Stato {
  tema: 'auto' | 'chiaro' | 'scuro';
  /** Stagione forzata a mano dalle impostazioni; `auto` segue il calendario. */
  stagione: Stagione | 'auto';
  /** Pasti che il proprietario vuole vedere nella giornata. */
  pastiAttivi: readonly Pasto[];
  /** Ingrediente -> stagioni in cui è stato spento. */
  ingredientiSpenti: Spegnimenti;
  /** Piatti che non si vogliono più vedere. */
  piattiEsclusi: readonly string[];
  /** Un menù per stagione, quello generato e messo da parte. */
  menu: Partial<Record<Stagione, MenuStagionale>>;
  /** Scelte e spunte, per data ISO. */
  scelte: Record<string, ScelteGiorno>;
  piano: Piano;
  sessioni: readonly Sessione[];
  /** Allenamenti ritoccati dal proprietario, per id. */
  allenamenti: Record<string, Allenamento>;
  /** Pensiero della home: quale giro si sta guardando, e di che giorno. */
  pensiero: { data: string; giro: number };
}

export type ChiaveStato = keyof Stato;

export interface Archivio {
  disponibile(): boolean;

  leggiProgetti(): Promise<Esito<Progetto[]>>;
  leggiProgetto(id: string): Promise<Esito<Progetto | null>>;
  salvaProgetto(progetto: Progetto): Promise<Esito<Progetto>>;
  cancellaProgetto(id: string): Promise<Esito<void>>;

  /** Ingredienti e piatti scritti dal proprietario, in aggiunta al catalogo. */
  leggiIngredientiPersonali(): Promise<Esito<Ingrediente[]>>;
  salvaIngredientePersonale(ingrediente: Ingrediente): Promise<Esito<Ingrediente>>;
  cancellaIngredientePersonale(id: string): Promise<Esito<void>>;
  leggiPiattiPersonali(): Promise<Esito<Piatto[]>>;
  salvaPiattoPersonale(piatto: Piatto): Promise<Esito<Piatto>>;
  cancellaPiattoPersonale(id: string): Promise<Esito<void>>;

  leggiStato<C extends ChiaveStato>(chiave: C, predefinito: Stato[C]): Promise<Esito<Stato[C]>>;
  scriviStato<C extends ChiaveStato>(chiave: C, valore: Stato[C]): Promise<Esito<void>>;
  rimuoviStato(chiave: ChiaveStato): Promise<Esito<void>>;

  azzeraTutto(): Promise<Esito<void>>;
}

/** L'unica implementazione in uso. Si cambia qui, in una riga sola. */
export const archivio: Archivio = archivioLocale;
