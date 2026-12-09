/**
 * Unica implementazione di `Archivio`, basata su `localStorage`.
 *
 * Questo è il SOLO file dell'app autorizzato a nominare `localStorage`: il
 * resto del codice passa dall'interfaccia, e la verifica `verifica:storage`
 * fa `grep` esattamente su questo vincolo.
 *
 * Perché `localStorage` e non IndexedDB: i dati sono piccoli (qualche
 * decina di progetti, un menù per stagione, lo storico delle sessioni),
 * l'accesso è sincrono e non serve nessuna migrazione di schema.
 * L'interfaccia è comunque asincrona, così il passaggio a IndexedDB non
 * cambia una riga fuori da qui.
 */
import type { Archivio, ChiaveStato, Stato } from './archivio.ts';
import type { Esito } from './esito.ts';
import type { Ingrediente, Piatto, Progetto } from './tipi.ts';
import { errore, ok } from './esito.ts';

const PREFISSO = 'giornata:';
const CHIAVE_PROGETTI = `${PREFISSO}progetti`;
const CHIAVE_INGREDIENTI = `${PREFISSO}ingredienti-personali`;
const CHIAVE_PIATTI = `${PREFISSO}piatti-personali`;
const chiaveStato = (chiave: ChiaveStato): string => `${PREFISSO}stato:${chiave}`;

function magazzino(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const prova = `${PREFISSO}prova`;
    localStorage.setItem(prova, '1');
    localStorage.removeItem(prova);
    return localStorage;
  } catch {
    return null;
  }
}

function leggiJson<T>(chiave: string, predefinito: T): T {
  const store = magazzino();
  if (store === null) return predefinito;
  const grezzo = store.getItem(chiave);
  if (grezzo === null) return predefinito;
  try {
    return JSON.parse(grezzo) as T;
  } catch {
    return predefinito;
  }
}

function scriviJson(chiave: string, valore: unknown): Esito<void> {
  const store = magazzino();
  if (store === null) return errore('errori.storageNonDisponibile');
  try {
    store.setItem(chiave, JSON.stringify(valore));
    return ok(undefined);
  } catch {
    return errore('errori.storagePieno');
  }
}

/** Salvataggio per id dentro una collezione: vale per tutte e tre. */
function salvaInElenco<T extends { id: string }>(chiave: string, elemento: T): Esito<T> {
  const elenco = leggiJson<T[]>(chiave, []);
  const indice = elenco.findIndex((voce) => voce.id === elemento.id);
  if (indice === -1) elenco.push(elemento);
  else elenco[indice] = elemento;
  const esito = scriviJson(chiave, elenco);
  return esito.ok ? ok(elemento) : errore(esito.errore);
}

function cancellaDaElenco<T extends { id: string }>(chiave: string, id: string): Esito<void> {
  return scriviJson(chiave, leggiJson<T[]>(chiave, []).filter((voce) => voce.id !== id));
}

export const archivioLocale: Archivio = {
  disponibile(): boolean {
    return magazzino() !== null;
  },

  async leggiProgetti(): Promise<Esito<Progetto[]>> {
    const progetti = leggiJson<Progetto[]>(CHIAVE_PROGETTI, []);
    return ok(Array.isArray(progetti) ? progetti : []);
  },

  async leggiProgetto(id: string): Promise<Esito<Progetto | null>> {
    return ok(leggiJson<Progetto[]>(CHIAVE_PROGETTI, []).find((p) => p.id === id) ?? null);
  },

  async salvaProgetto(progetto: Progetto): Promise<Esito<Progetto>> {
    return salvaInElenco(CHIAVE_PROGETTI, progetto);
  },

  async cancellaProgetto(id: string): Promise<Esito<void>> {
    return cancellaDaElenco<Progetto>(CHIAVE_PROGETTI, id);
  },

  async leggiIngredientiPersonali(): Promise<Esito<Ingrediente[]>> {
    return ok(leggiJson<Ingrediente[]>(CHIAVE_INGREDIENTI, []));
  },

  async salvaIngredientePersonale(ingrediente: Ingrediente): Promise<Esito<Ingrediente>> {
    return salvaInElenco(CHIAVE_INGREDIENTI, ingrediente);
  },

  async cancellaIngredientePersonale(id: string): Promise<Esito<void>> {
    return cancellaDaElenco<Ingrediente>(CHIAVE_INGREDIENTI, id);
  },

  async leggiPiattiPersonali(): Promise<Esito<Piatto[]>> {
    return ok(leggiJson<Piatto[]>(CHIAVE_PIATTI, []));
  },

  async salvaPiattoPersonale(piatto: Piatto): Promise<Esito<Piatto>> {
    return salvaInElenco(CHIAVE_PIATTI, piatto);
  },

  async cancellaPiattoPersonale(id: string): Promise<Esito<void>> {
    return cancellaDaElenco<Piatto>(CHIAVE_PIATTI, id);
  },

  async leggiStato<C extends ChiaveStato>(chiave: C, predefinito: Stato[C]): Promise<Esito<Stato[C]>> {
    return ok(leggiJson<Stato[C]>(chiaveStato(chiave), predefinito));
  },

  async scriviStato<C extends ChiaveStato>(chiave: C, valore: Stato[C]): Promise<Esito<void>> {
    return scriviJson(chiaveStato(chiave), valore);
  },

  async rimuoviStato(chiave: ChiaveStato): Promise<Esito<void>> {
    const store = magazzino();
    if (store === null) return errore('errori.storageNonDisponibile');
    store.removeItem(chiaveStato(chiave));
    return ok(undefined);
  },

  async azzeraTutto(): Promise<Esito<void>> {
    const store = magazzino();
    if (store === null) return errore('errori.storageNonDisponibile');
    const daRimuovere: string[] = [];
    for (let i = 0; i < store.length; i += 1) {
      const chiave = store.key(i);
      if (chiave !== null && chiave.startsWith(PREFISSO)) daRimuovere.push(chiave);
    }
    for (const chiave of daRimuovere) store.removeItem(chiave);
    return ok(undefined);
  },
};
