/**
 * Quante calorie e quali macronutrienti servono, e quanto ne copre quello
 * che c'è nel piatto.
 *
 * ATTENZIONE alle fonti: i siti indicati (EFSA per i valori di riferimento,
 * CREA per la composizione degli alimenti) non erano raggiungibili dalla
 * rete di questa sessione, quindi i coefficienti qui sotto vengono da
 * conoscenza generale e non sono stati letti su quelle pagine. Sono gli
 * standard usati di solito, ma vanno verificati prima di prenderli come
 * oro colato: sono linee guida, come tutto il resto dell'app.
 *
 * Il conto è quello classico in due passi:
 *   1. metabolismo basale (Mifflin-St Jeor, 1990)
 *   2. fabbisogno = basale x livello di attività (PAL)
 * e poi i macronutrienti come quote dell'energia, con le proteine fissate
 * sul peso corporeo invece che in percentuale.
 */
import { PASTI } from './tipi.ts';
import type { Macro, Pasto, Piatto, Valori } from './tipi.ts';

export const SESSI = ['uomo', 'donna'] as const;
export type Sesso = (typeof SESSI)[number];

export const ATTIVITA = ['bassa', 'media', 'alta', 'molto-alta'] as const;
export type Attivita = (typeof ATTIVITA)[number];

/** Livelli di attività fisica (PAL): basale x PAL = fabbisogno. */
export const PAL: Readonly<Record<Attivita, number>> = {
  bassa: 1.4,
  media: 1.6,
  alta: 1.75,
  'molto-alta': 1.9,
};

export interface Profilo {
  sesso: Sesso;
  /** Anni. */
  eta: number;
  /** Chilogrammi. */
  peso: number;
  /** Centimetri. */
  altezza: number;
  attivita: Attivita;
  /** Proteine volute per chilo di peso: 1,6 g/kg per chi si allena. */
  proteinePerKg: number;
  /** Quota dell'energia che arriva dai grassi (0,30 = 30%). */
  quotaGrassi: number;
}

export const PROFILO_PREDEFINITO: Profilo = {
  sesso: 'uomo',
  eta: 30,
  peso: 75,
  altezza: 178,
  attivita: 'alta',
  proteinePerKg: 1.6,
  quotaGrassi: 0.3,
};

/** Energia dei macronutrienti: 4 kcal al grammo, 9 per i grassi. */
export function kcalDa(valori: Macro): number {
  return Math.round(valori.proteine * 4 + valori.carboidrati * 4 + valori.grassi * 9);
}

/** Metabolismo basale secondo Mifflin-St Jeor. */
export function metabolismoBasale(profilo: Profilo): number {
  const base = 10 * profilo.peso + 6.25 * profilo.altezza - 5 * profilo.eta;
  return Math.round(profilo.sesso === 'uomo' ? base + 5 : base - 161);
}

/** Fabbisogno energetico del giorno: basale x PAL, arrotondato a 10 kcal. */
export function fabbisogno(profilo: Profilo): number {
  const grezzo = metabolismoBasale(profilo) * PAL[profilo.attivita];
  return Math.round(grezzo / 10) * 10;
}

export interface Obiettivi extends Valori {
  kcal: number;
  /** Grammi di fibra al giorno: valore di riferimento per un adulto. */
  fibra: number;
}

export const FIBRA_AL_GIORNO = 25;

/**
 * Gli obiettivi del giorno. Prima le proteine (sul peso), poi i grassi
 * (quota dell'energia), e i carboidrati si prendono quello che resta: è
 * l'ordine che regge anche quando le calorie cambiano.
 */
export function obiettivi(profilo: Profilo): Obiettivi {
  const kcal = fabbisogno(profilo);
  const proteine = Math.round(profilo.peso * profilo.proteinePerKg);
  const grassi = Math.round((kcal * profilo.quotaGrassi) / 9);
  const restanti = kcal - proteine * 4 - grassi * 9;
  const carboidrati = Math.max(0, Math.round(restanti / 4));
  return { kcal, proteine, carboidrati, grassi, fibra: FIBRA_AL_GIORNO };
}

/**
 * Come si spartisce la giornata fra i pasti, a pasti tutti accesi.
 * È lo schema della dieta tipo portata dal proprietario (15% colazione,
 * 7,5% per spuntino e merenda, 35% pranzo e cena).
 */
export const QUOTE: Readonly<Record<Pasto, number>> = {
  colazione: 0.15,
  spuntino: 0.075,
  pranzo: 0.35,
  merenda: 0.075,
  cena: 0.35,
};

/** Le quote dei soli pasti accesi, riportate a somma 1. */
export function quotePasti(attivi: readonly Pasto[]): Record<Pasto, number> {
  const accesi = PASTI.filter((pasto) => attivi.includes(pasto));
  const totale = accesi.reduce((somma, pasto) => somma + QUOTE[pasto], 0);
  const fuori = {} as Record<Pasto, number>;
  for (const pasto of PASTI) {
    fuori[pasto] = accesi.includes(pasto) && totale > 0 ? QUOTE[pasto] / totale : 0;
  }
  return fuori;
}

/** Gli obiettivi di un pasto: la quota della giornata che gli tocca. */
export function obiettivoPasto(giorno: Obiettivi, quota: number): Obiettivi {
  return {
    kcal: Math.round(giorno.kcal * quota),
    proteine: Math.round(giorno.proteine * quota),
    carboidrati: Math.round(giorno.carboidrati * quota),
    grassi: Math.round(giorno.grassi * quota),
    fibra: Math.round(giorno.fibra * quota),
  };
}

/** Gli obiettivi di ogni pasto acceso, già spartiti. */
export function obiettiviPasti(
  giorno: Obiettivi,
  attivi: readonly Pasto[],
): Record<Pasto, Obiettivi> {
  const quote = quotePasti(attivi);
  const fuori = {} as Record<Pasto, Obiettivi>;
  for (const pasto of PASTI) fuori[pasto] = obiettivoPasto(giorno, quote[pasto]);
  return fuori;
}

export const VALORI_ZERO: Valori = { proteine: 0, carboidrati: 0, grassi: 0, fibra: 0 };

export function sommaValori(valori: readonly Valori[]): Valori {
  return valori.reduce(
    (somma, uno) => ({
      proteine: somma.proteine + uno.proteine,
      carboidrati: somma.carboidrati + uno.carboidrati,
      grassi: somma.grassi + uno.grassi,
      fibra: somma.fibra + uno.fibra,
    }),
    VALORI_ZERO,
  );
}

/** I valori dei piatti che li hanno: quelli scritti a mano possono non averli. */
export function valoriDi(piatti: readonly (Piatto | undefined)[]): Valori {
  return sommaValori(piatti.flatMap((piatto) => (piatto?.valori === undefined ? [] : [piatto.valori])));
}

/** Quanti piatti su quelli dati non hanno valori: per non mentire sui totali. */
export function senzaValori(piatti: readonly (Piatto | undefined)[]): number {
  return piatti.filter((piatto) => piatto === undefined || piatto.valori === undefined).length;
}

/** Da 0 a 1 e oltre: quanto il mangiato copre l'obiettivo. */
export function copertura(avuto: number, obiettivo: number): number {
  return obiettivo <= 0 ? 0 : avuto / obiettivo;
}

export type Giudizio = 'sotto' | 'ok' | 'sopra';

/** Con il 15% di tolleranza: l'app dà linee guida, non una bilancia. */
export function giudizio(avuto: number, obiettivo: number, tolleranza = 0.15): Giudizio {
  const quanto = copertura(avuto, obiettivo);
  if (quanto < 1 - tolleranza) return 'sotto';
  if (quanto > 1 + tolleranza) return 'sopra';
  return 'ok';
}
