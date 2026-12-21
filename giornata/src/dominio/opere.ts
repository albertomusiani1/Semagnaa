/**
 * Libri e film: quello che c'è da leggere e da vedere.
 *
 * Una sola struttura per tutto — romanzi, saggi, graphic novel, fumetti,
 * film e serie — perché le domande che ci si fa sopra sono le stesse: di
 * che tipo è, di che genere, quanto è lungo, l'ho già finito.
 *
 * Modulo puro: niente DOM, niente storage, nessun testo dell'interfaccia.
 */
import { generatore, mescola, semeDa } from './casuale.ts';
import { normalizza } from './testo.ts';

export const TIPI_CARTA = ['romanzo', 'saggio', 'graphic-novel', 'fumetto'] as const;
export const TIPI_SCHERMO = ['film', 'serie'] as const;
export const TIPI = [...TIPI_CARTA, ...TIPI_SCHERMO] as const;

export type Tipo = (typeof TIPI)[number];
export type Mondo = 'carta' | 'schermo';

export const STATI = ['da-fare', 'in-corso', 'finito'] as const;
export type Stato = (typeof STATI)[number];

/** I generi: separati, perché «thriller» su carta e su schermo non è lo stesso scaffale. */
export const GENERI_CARTA = [
  'romanzo-letterario', 'giallo', 'thriller', 'fantascienza', 'fantasy', 'horror',
  'storico', 'biografia', 'saggistica', 'avventura', 'umoristico', 'romantico',
  'supereroi', 'graphic-journalism', 'poesia',
] as const;

export const GENERI_SCHERMO = [
  'commedia', 'drammatico', 'thriller', 'giallo', 'fantascienza', 'fantasy', 'horror',
  'azione', 'animazione', 'documentario', 'storico', 'guerra', 'western', 'musicale',
  'romantico', 'biografico',
] as const;

export type Genere = (typeof GENERI_CARTA)[number] | (typeof GENERI_SCHERMO)[number];

export interface Opera {
  id: string;
  titolo: string;
  tipo: Tipo;
  /** Chi l'ha scritto o chi l'ha diretto. */
  autore?: string;
  anno?: number;
  generi: readonly Genere[];
  /** Minuti per film e serie, pagine per tutto il resto. */
  durata?: number;
  stato: Stato;
  /** Da una a cinque stelle, solo per quello che è finito. */
  voto?: number;
  nota?: string;
  aggiuntoIl: string;
}

export function mondoDi(tipo: Tipo): Mondo {
  return (TIPI_SCHERMO as readonly string[]).includes(tipo) ? 'schermo' : 'carta';
}

export function generiDi(mondo: Mondo): readonly Genere[] {
  return mondo === 'schermo' ? GENERI_SCHERMO : GENERI_CARTA;
}

/* --- Lunghezza ------------------------------------------------------------ */

export const LUNGHEZZE = ['corto', 'medio', 'lungo'] as const;
export type Lunghezza = (typeof LUNGHEZZE)[number];

/**
 * Le soglie: minuti per lo schermo, pagine per la carta. Sono tagli a occhio,
 * servono solo a dire «stasera ho poco tempo».
 */
const SOGLIE: Readonly<Record<Mondo, readonly [number, number]>> = {
  schermo: [100, 135],
  carta: [250, 450],
};

/** In che fascia cade un'opera, se la sua lunghezza è nota. */
export function lunghezzaDi(opera: Opera): Lunghezza | undefined {
  if (opera.durata === undefined) return undefined;
  const [corto, medio] = SOGLIE[mondoDi(opera.tipo)];
  if (opera.durata <= corto) return 'corto';
  return opera.durata <= medio ? 'medio' : 'lungo';
}

/* --- Ricerca -------------------------------------------------------------- */

export interface Filtri {
  testo?: string;
  tipi?: readonly Tipo[];
  generi?: readonly Genere[];
  stati?: readonly Stato[];
  lunghezze?: readonly Lunghezza[];
}

/**
 * Le opere che passano i filtri. Un filtro vuoto o assente non filtra niente;
 * i generi vanno in OR (chi ne chiede due accetta entrambi), il testo cerca
 * nel titolo e nell'autore senza badare ad accenti e maiuscole.
 */
export function cerca(opere: readonly Opera[], filtri: Filtri): Opera[] {
  const testo = normalizza(filtri.testo ?? '');
  return opere.filter((opera) => {
    if (testo !== '' && !normalizza(`${opera.titolo} ${opera.autore ?? ''}`).includes(testo)) {
      return false;
    }
    if (filtri.tipi !== undefined && filtri.tipi.length > 0 && !filtri.tipi.includes(opera.tipo)) {
      return false;
    }
    if (filtri.stati !== undefined && filtri.stati.length > 0 && !filtri.stati.includes(opera.stato)) {
      return false;
    }
    if (
      filtri.generi !== undefined &&
      filtri.generi.length > 0 &&
      !opera.generi.some((genere) => filtri.generi?.includes(genere))
    ) {
      return false;
    }
    if (filtri.lunghezze !== undefined && filtri.lunghezze.length > 0) {
      const sua = lunghezzaDi(opera);
      // Senza lunghezza non si può escludere né includere: resta fuori solo
      // quando si sta chiedendo apposta «qualcosa di corto».
      if (sua === undefined || !filtri.lunghezze.includes(sua)) return false;
    }
    return true;
  });
}

/* --- Il consiglio --------------------------------------------------------- */

/**
 * Tre o quattro titoli a caso fra quelli che rispondono ai filtri, pescati
 * solo fra quelli non ancora finiti: consigliare un film già visto non
 * aiuta. Con un seme uguale escono sempre gli stessi, così il test regge e
 * «un'altra proposta» è una scelta, non un caso.
 */
export function consiglia(
  opere: readonly Opera[],
  filtri: Filtri,
  seme: number,
  quanti = 3,
): Opera[] {
  const candidati = cerca(opere, { ...filtri, stati: ['da-fare', 'in-corso'] });
  return mescola(candidati, generatore(seme)).slice(0, quanti);
}

export function semePerConsiglio(quando: string, giro: number): number {
  return semeDa(`consiglio:${quando}:${giro}`);
}

/* --- Dettare a voce ------------------------------------------------------- */

/** Le parole che, dette insieme al titolo, dicono di che cosa si tratta. */
const PAROLE_TIPO: Readonly<Record<string, Tipo>> = {
  romanzo: 'romanzo', libro: 'romanzo', saggio: 'saggio', manuale: 'saggio',
  'graphic novel': 'graphic-novel', graphic: 'graphic-novel',
  fumetto: 'fumetto', manga: 'fumetto', albo: 'fumetto',
  film: 'film', pellicola: 'film', serie: 'serie', 'serie tv': 'serie',
};

const PAROLE_GENERE: Readonly<Record<string, Genere>> = {
  giallo: 'giallo', thriller: 'thriller', fantascienza: 'fantascienza',
  fantasy: 'fantasy', horror: 'horror', storico: 'storico', storica: 'storico',
  biografia: 'biografia', biografico: 'biografico', avventura: 'avventura',
  comico: 'umoristico', umoristico: 'umoristico', commedia: 'commedia',
  drammatico: 'drammatico', dramma: 'drammatico', azione: 'azione',
  animazione: 'animazione', documentario: 'documentario', guerra: 'guerra',
  western: 'western', musicale: 'musicale', romantico: 'romantico',
  supereroi: 'supereroi', poesia: 'poesia', saggistica: 'saggistica',
};

export interface Dettatura {
  titolo: string;
  tipo?: Tipo;
  generi: readonly Genere[];
}

/**
 * Legge una frase dettata e ne tira fuori quello che riesce.
 *
 * «il nome della rosa romanzo giallo» diventa titolo «Il nome della rosa»,
 * tipo romanzo, genere giallo. Quello che non riconosce resta nel titolo:
 * meglio un titolo lungo da correggere che un dato inventato.
 */
export function leggiDettatura(frase: string): Dettatura {
  const parole = frase.trim().split(/\s+/).filter((p) => p !== '');
  const generi: Genere[] = [];
  let tipo: Tipo | undefined;

  // Si legge dalla fine: dettando si dice prima il titolo e poi com'è
  // fatto. Appena spunta una parola che non è né un tipo né un genere ci si
  // ferma, così «Il giallo di via dei fiori» resta tutto titolo.
  let quante = parole.length;
  while (quante > 0) {
    const una = normalizza(parole[quante - 1] ?? '');
    const due = quante > 1 ? `${normalizza(parole[quante - 2] ?? '')} ${una}` : '';
    const tipoDue = due === '' ? undefined : PAROLE_TIPO[due];
    if (tipoDue !== undefined) {
      tipo = tipoDue;
      quante -= 2;
      continue;
    }
    const tipoUno = PAROLE_TIPO[una];
    if (tipoUno !== undefined) {
      tipo = tipoUno;
      quante -= 1;
      continue;
    }
    const genere = PAROLE_GENERE[una];
    if (genere !== undefined) {
      if (!generi.includes(genere)) generi.unshift(genere);
      quante -= 1;
      continue;
    }
    break;
  }

  // Se la frase era fatta solo di etichette non c'è titolo: meglio tenersela
  // tutta come titolo che salvare un'opera senza nome.
  if (quante === 0) return { titolo: maiuscola(parole.join(' ')), generi: [] };

  return {
    titolo: maiuscola(parole.slice(0, quante).join(' ').replace(/[,;.]+$/, '').trim()),
    ...(tipo !== undefined ? { tipo } : {}),
    generi,
  };
}

function maiuscola(testo: string): string {
  return testo === '' ? '' : testo.charAt(0).toUpperCase() + testo.slice(1);
}

/* --- Conti ---------------------------------------------------------------- */

export function quanteDaFare(opere: readonly Opera[], mondo: Mondo): number {
  return opere.filter((o) => mondoDi(o.tipo) === mondo && o.stato !== 'finito').length;
}
