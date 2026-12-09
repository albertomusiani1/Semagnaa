/**
 * Unica implementazione di `Archivio`, basata su `localStorage`.
 *
 * Questo è il SOLO file dell'app autorizzato a nominare `localStorage`: lo
 * verifica `npm run verifica:stato`, che fa `grep` su tutto `src/`.
 *
 * Perché `localStorage`: i dati sono piccoli (un menù per stagione, lo
 * storico delle sessioni, qualche decina di pensieri), l'accesso è sincrono
 * e non c'è nessuna migrazione di schema da gestire. L'interfaccia resta
 * asincrona, così il giorno in cui servisse IndexedDB non cambia una riga
 * fuori da qui.
 */
import type { Archivio, Chiave, Dati } from './archivio.ts';
import type { Esito } from '../dominio/esito.ts';
import { errore, ok } from '../dominio/esito.ts';

const PREFISSO = 'giornata:';
const chiaveVera = (chiave: Chiave): string => `${PREFISSO}${chiave}`;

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

export const archivioLocale: Archivio = {
  disponibile(): boolean {
    return magazzino() !== null;
  },

  async leggi<C extends Chiave>(chiave: C, predefinito: Dati[C]): Promise<Esito<Dati[C]>> {
    const store = magazzino();
    if (store === null) return ok(predefinito);
    const grezzo = store.getItem(chiaveVera(chiave));
    if (grezzo === null) return ok(predefinito);
    try {
      return ok(JSON.parse(grezzo) as Dati[C]);
    } catch {
      // Dato illeggibile: meglio ripartire dal predefinito che piantarsi.
      return ok(predefinito);
    }
  },

  async scrivi<C extends Chiave>(chiave: C, valore: Dati[C]): Promise<Esito<void>> {
    const store = magazzino();
    if (store === null) return errore('errori.storageNonDisponibile');
    try {
      store.setItem(chiaveVera(chiave), JSON.stringify(valore));
      return ok(undefined);
    } catch {
      return errore('errori.storagePieno');
    }
  },

  async azzera(): Promise<Esito<void>> {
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
