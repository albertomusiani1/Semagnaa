/**
 * Il negozio: tutti i dati dell'app come segnali, più le azioni che li
 * cambiano. È l'unico punto che parla con l'archivio.
 *
 * Come funziona: ogni chiave di `Dati` diventa un segnale. Si legge con
 * `.value` dentro i componenti (che si ridisegnano da soli) e si scrive con
 * le azioni qui sotto, che salvano subito. Niente provider, niente contesti,
 * niente reducer: i dati sono di una persona sola su un telefono solo.
 */
import { batch, computed, signal } from '@preact/signals';
import type { Signal } from '@preact/signals';
import { archivio } from './archivio.ts';
import type { Chiave, Dati } from './archivio.ts';
import { INGREDIENTI_SEED } from '../dominio/ingredienti-seed.ts';
import { PIATTI_SEED } from '../dominio/piatti-seed.ts';
import { ALLENAMENTI_SEED } from '../dominio/allenamenti-seed.ts';
import { PIANO_PREDEFINITO, commutaSessione as commuta, pianoDiStagione } from '../dominio/allenamenti.ts';
import { generaMenu, semeNuovo, vociDelGiorno } from '../dominio/menu.ts';
import type { MiraPasto } from '../dominio/menu.ts';
import type { Opera } from '../dominio/opere.ts';
import { dataISO, giornoDi, lunediDi, stagioneDi } from '../dominio/calendario.ts';
import {
  PROFILO_PREDEFINITO,
  obiettiviPasti,
  obiettivi as obiettiviDa,
  senzaValori,
  valoriDi,
} from '../dominio/nutrizione.ts';
import type { Obiettivi } from '../dominio/nutrizione.ts';
import { PASTI } from '../dominio/tipi.ts';
import type {
  Allenamento,
  Giorno,
  Impegno,
  Ingrediente,
  MenuStagionale,
  Pasto,
  Piatto,
  Progetto,
  Sessione,
  Stagione,
  TipoAllenamento,
} from '../dominio/tipi.ts';

/* --- I segnali ------------------------------------------------------------ */

const PREDEFINITI: Dati = {
  tema: 'auto',
  stagione: 'auto',
  pastiAttivi: PASTI,
  ingredientiSpenti: {},
  ingredientiPersonali: [],
  piattiPersonali: [],
  piattiEsclusi: [],
  menu: {},
  scelte: {},
  piano: PIANO_PREDEFINITO,
  sessioni: [],
  allenamenti: {},
  progetti: [],
  opere: [],
  pensiero: { data: '', giro: 0 },
  profilo: PROFILO_PREDEFINITO,
};

type Segnali = { [C in Chiave]: Signal<Dati[C]> };

const segnali = Object.fromEntries(
  (Object.keys(PREDEFINITI) as Chiave[]).map((chiave) => [chiave, signal(PREDEFINITI[chiave])]),
) as Segnali;

export const dati: Segnali = segnali;

/** Vero quando i dati sono stati letti: prima si mostra solo l'attesa. */
export const pronto = signal(false);

/** Messaggio di errore quando il telefono rifiuta di salvare. */
export const erroreSalvataggio = signal<string | null>(null);

/** La data di oggi: cambia se l'app resta aperta oltre la mezzanotte. */
export const oggi = signal(dataISO());

/** L'ora corrente: la home apre da sola il pasto della fascia in cui siamo. */
export const ora = signal(new Date().getHours());

export function aggiornaOra(): void {
  const adesso = new Date().getHours();
  if (adesso !== ora.value) ora.value = adesso;
}

export function aggiornaOggi(): void {
  const adesso = dataISO();
  if (adesso !== oggi.value) oggi.value = adesso;
}

async function salva<C extends Chiave>(chiave: C, valore: Dati[C]): Promise<void> {
  segnali[chiave].value = valore;
  const esito = await archivio.scrivi(chiave, valore);
  erroreSalvataggio.value = esito.ok ? null : esito.errore;
}

/** Carica tutto una volta sola, prima del primo disegno. */
export async function carica(): Promise<void> {
  const letti = await Promise.all(
    (Object.keys(PREDEFINITI) as Chiave[]).map(async (chiave) => {
      const esito = await archivio.leggi(chiave, PREDEFINITI[chiave]);
      return [chiave, esito.ok ? esito.dato : PREDEFINITI[chiave]] as const;
    }),
  );
  batch(() => {
    for (const [chiave, valore] of letti) segnali[chiave].value = valore as never;
    oggi.value = dataISO();
    pronto.value = true;
  });
}

/* --- Viste derivate ------------------------------------------------------- */

/** Il catalogo completo: quello di serie più quello scritto a mano. */
export const ingredienti = computed<readonly Ingrediente[]>(() => {
  const perId = new Map(INGREDIENTI_SEED.map((i) => [i.id, i]));
  for (const mio of dati.ingredientiPersonali.value) perId.set(mio.id, { ...mio, personale: true });
  return [...perId.values()];
});

export const piatti = computed<readonly Piatto[]>(() => {
  const perId = new Map(PIATTI_SEED.map((p) => [p.id, p]));
  for (const mio of dati.piattiPersonali.value) perId.set(mio.id, { ...mio, personale: true });
  return [...perId.values()];
});

export const piattiPerId = computed(() => new Map(piatti.value.map((piatto) => [piatto.id, piatto])));

export const stagione = computed<Stagione>(() =>
  dati.stagione.value === 'auto' ? stagioneDi(oggi.value) : dati.stagione.value,
);

export const giornoOggi = computed<Giorno>(() => giornoDi(oggi.value));

export const allenamenti = computed<readonly Allenamento[]>(() =>
  ALLENAMENTI_SEED.map((allenamento) => dati.allenamenti.value[allenamento.id] ?? allenamento),
);

/** Il piano della settimana, già corretto per la stagione in corso. */
export const piano = computed(() => pianoDiStagione(dati.piano.value, allenamenti.value, stagione.value));

export const scelteDiOggi = computed(() => dati.scelte.value[oggi.value] ?? { scelti: {}, fatti: [] });

/** La chiave con cui un menù sta nello storage: stagione più lunedì. */
export function chiaveMenu(quale: Stagione, lunedi: string): string {
  return `${quale}:${lunedi}`;
}

/** Il lunedì della settimana in corso. */
export const lunediDiOggi = computed(() => lunediDi(oggi.value));

/** Il menù di una settimana, se è già stato generato. */
export function menuDi(quale: Stagione, lunedi: string): MenuStagionale | undefined {
  return dati.menu.value[chiaveMenu(quale, lunedi)];
}

/** Le voci di oggi, con dentro la scelta del giorno se c'è stata. */
export const giornataDiOggi = computed(() => {
  const menu = menuDi(stagione.value, lunediDiOggi.value);
  if (menu === undefined) return [];
  const scelte = scelteDiOggi.value;
  return vociDelGiorno(menu, giornoOggi.value).map((voce) => ({
    ...voce,
    scelto: scelte.scelti[voce.pasto] ?? voce.piattoId,
    fatto: scelte.fatti.includes(voce.pasto),
  }));
});

/** Calorie e macronutrienti del giorno, dal profilo. */
export const obiettiviDelGiorno = computed(() => obiettiviDa(dati.profilo.value));

/** Gli obiettivi pasto per pasto, già divisi fra i soli pasti accesi. */
export const obiettiviDeiPasti = computed(() =>
  obiettiviPasti(obiettiviDelGiorno.value, dati.pastiAttivi.value),
);

/** Calorie e proteine degli obiettivi: è quello a cui mira il generatore. */
function mireDeiPasti(obiettivi: Record<Pasto, Obiettivi>): Partial<Record<Pasto, MiraPasto>> {
  const fuori: Partial<Record<Pasto, MiraPasto>> = {};
  for (const pasto of PASTI) {
    fuori[pasto] = { kcal: obiettivi[pasto].kcal, proteine: obiettivi[pasto].proteine };
  }
  return fuori;
}

/** Quanto c'è nel piatto oggi, sommando i piatti scelti. */
export const valoriDiOggi = computed(() => {
  const scelti = giornataDiOggi.value.map((riga) => piattiPerId.value.get(riga.scelto));
  return { valori: valoriDi(scelti), senza: senzaValori(scelti) };
});

/* --- Azioni: dieta -------------------------------------------------------- */

export async function generaPerStagione(
  quale: Stagione,
  lunedi: string,
  seme?: number,
): Promise<void> {
  const menu = generaMenu(
    piatti.value,
    ingredienti.value,
    quale,
    // Il seme parte dal lunedì: settimane diverse, menù diversi, e la
    // stessa settimana rigenerata a mano resta comunque sua.
    seme ?? semeNuovo(quale, lunedi),
    {
      pasti: dati.pastiAttivi.value,
      piattiEsclusi: dati.piattiEsclusi.value,
      adesso: oggi.value,
      mire: mireDeiPasti(obiettiviDeiPasti.value),
    },
    dati.ingredientiSpenti.value,
  );
  await salva('menu', { ...dati.menu.value, [chiaveMenu(quale, lunedi)]: menu });
}

/** Il menù di una settimana, generandolo se non c'è ancora. */
export async function assicuraMenu(lunedi: string = lunediDiOggi.value): Promise<void> {
  if (menuDi(stagione.value, lunedi) === undefined) {
    await generaPerStagione(stagione.value, lunedi);
  }
}

/** Dopo aver toccato ingredienti o piatti, i menù salvati non valgono più. */
async function scartaMenu(): Promise<void> {
  await salva('menu', {});
}

/**
 * Accende o spegne un ingrediente in una stagione. Due meccanismi apposta:
 * spegnere una stagione prevista dal catalogo scrive solo l'elenco degli
 * spegnimenti (così il catalogo resta aggiornabile); accenderne una che il
 * catalogo non prevede ("le fragole le mangio anche d'inverno") salva una
 * copia personale dell'ingrediente, che da lì in poi vince.
 */
export async function commutaStagione(ingrediente: Ingrediente, quale: Stagione): Promise<void> {
  const spenti = dati.ingredientiSpenti.value;
  const spentiQui = spenti[ingrediente.id] ?? [];
  const previsto = ingrediente.stagioni.includes(quale);
  const attivo = previsto && !spentiQui.includes(quale);

  if (attivo) {
    await salva('ingredientiSpenti', { ...spenti, [ingrediente.id]: [...spentiQui, quale] });
  } else {
    const rimasti = spentiQui.filter((s) => s !== quale);
    const aggiornati = { ...spenti };
    if (rimasti.length === 0) delete aggiornati[ingrediente.id];
    else aggiornati[ingrediente.id] = rimasti;
    await salva('ingredientiSpenti', aggiornati);

    if (!previsto) {
      await salvaIngrediente({ ...ingrediente, stagioni: [...ingrediente.stagioni, quale], personale: true });
    }
  }
  await scartaMenu();
}

/**
 * Spegne o riaccende un gruppo intero in una stagione, con un salvataggio
 * solo. Riaccendere rimette quello che il catalogo prevede: non inventa
 * stagioni nuove, per quelle c'è il tocco sul singolo ingrediente.
 */
export async function commutaGruppo(
  gruppo: readonly Ingrediente[],
  quale: Stagione,
  accendi: boolean,
): Promise<void> {
  const spenti = { ...dati.ingredientiSpenti.value };
  for (const ingrediente of gruppo) {
    const spentiQui = spenti[ingrediente.id] ?? [];
    if (accendi) {
      const rimasti = spentiQui.filter((s) => s !== quale);
      if (rimasti.length === 0) delete spenti[ingrediente.id];
      else spenti[ingrediente.id] = rimasti;
    } else if (!spentiQui.includes(quale)) {
      spenti[ingrediente.id] = [...spentiQui, quale];
    }
  }
  await salva('ingredientiSpenti', spenti);
  await scartaMenu();
}

export async function salvaIngrediente(ingrediente: Ingrediente): Promise<void> {
  const altri = dati.ingredientiPersonali.value.filter((i) => i.id !== ingrediente.id);
  await salva('ingredientiPersonali', [...altri, ingrediente]);
  await scartaMenu();
}

export async function eliminaIngrediente(id: string): Promise<void> {
  await salva(
    'ingredientiPersonali',
    dati.ingredientiPersonali.value.filter((i) => i.id !== id),
  );
  await scartaMenu();
}

export async function salvaPiatto(piatto: Piatto): Promise<void> {
  const altri = dati.piattiPersonali.value.filter((p) => p.id !== piatto.id);
  await salva('piattiPersonali', [...altri, piatto]);
  await scartaMenu();
}

export async function eliminaPiatto(id: string): Promise<void> {
  await salva(
    'piattiPersonali',
    dati.piattiPersonali.value.filter((p) => p.id !== id),
  );
  await scartaMenu();
}

export async function commutaPiattoEscluso(id: string): Promise<void> {
  const esclusi = dati.piattiEsclusi.value;
  await salva('piattiEsclusi', esclusi.includes(id) ? esclusi.filter((x) => x !== id) : [...esclusi, id]);
  await scartaMenu();
}

export async function impostaPastiAttivi(pasti: readonly Pasto[]): Promise<void> {
  await salva('pastiAttivi', pasti.length > 0 ? pasti : PASTI);
  await scartaMenu();
}

/* --- Azioni: la giornata -------------------------------------------------- */

export async function scegliPiatto(data: string, pasto: Pasto, piattoId: string): Promise<void> {
  const tutte = dati.scelte.value;
  const giorno = tutte[data] ?? { scelti: {}, fatti: [] };
  await salva('scelte', { ...tutte, [data]: { ...giorno, scelti: { ...giorno.scelti, [pasto]: piattoId } } });
}

export async function commutaPasto(data: string, pasto: Pasto): Promise<void> {
  const tutte = dati.scelte.value;
  const giorno = tutte[data] ?? { scelti: {}, fatti: [] };
  const fatti = giorno.fatti.includes(pasto)
    ? giorno.fatti.filter((p) => p !== pasto)
    : [...giorno.fatti, pasto];
  await salva('scelte', { ...tutte, [data]: { ...giorno, fatti } });
}

/* --- Azioni: allenamento -------------------------------------------------- */

export async function impostaImpegno(giorno: Giorno, impegno: Impegno): Promise<void> {
  await salva('piano', { ...dati.piano.value, [giorno]: impegno });
}

export async function commutaFatto(sessione: Sessione): Promise<void> {
  await salva('sessioni', commuta(dati.sessioni.value, sessione));
}

export async function salvaAllenamento(allenamento: Allenamento): Promise<void> {
  await salva('allenamenti', { ...dati.allenamenti.value, [allenamento.id]: allenamento });
}

export async function ripristinaAllenamento(tipo: TipoAllenamento): Promise<void> {
  const modifiche = { ...dati.allenamenti.value };
  delete modifiche[tipo];
  await salva('allenamenti', modifiche);
}

/* --- Azioni: pensieri ----------------------------------------------------- */

export async function salvaProgetto(progetto: Progetto): Promise<void> {
  const altri = dati.progetti.value.filter((p) => p.id !== progetto.id);
  await salva('progetti', [...altri, progetto]);
}

export async function eliminaProgetto(id: string): Promise<void> {
  await salva(
    'progetti',
    dati.progetti.value.filter((p) => p.id !== id),
  );
}

/* --- Azioni: libri e film ------------------------------------------------- */

/** Le opere in ordine: prima le più recenti, a parità di data per titolo. */
export const opere = computed(() =>
  [...dati.opere.value].sort(
    (a, b) => b.aggiuntoIl.localeCompare(a.aggiuntoIl) || a.titolo.localeCompare(b.titolo, 'it'),
  ),
);

export async function salvaOpera(opera: Opera): Promise<void> {
  const altre = dati.opere.value.filter((o) => o.id !== opera.id);
  await salva('opere', [...altre, opera]);
}

export async function eliminaOpera(id: string): Promise<void> {
  await salva(
    'opere',
    dati.opere.value.filter((o) => o.id !== id),
  );
}

/** Il giro del consiglio: toccando «un'altra» cambia il seme e cambiano i titoli. */
export const giroConsiglio = signal(0);

export async function cambiaPensiero(): Promise<void> {
  const corrente = dati.pensiero.value;
  const giro = corrente.data === oggi.value ? corrente.giro + 1 : 1;
  await salva('pensiero', { data: oggi.value, giro });
}

export const giroPensiero = computed(() =>
  dati.pensiero.value.data === oggi.value ? dati.pensiero.value.giro : 0,
);

/* --- Azioni: impostazioni ------------------------------------------------- */

export async function impostaTema(tema: Dati['tema']): Promise<void> {
  await salva('tema', tema);
  applicaTema(tema);
}

export function applicaTema(tema: Dati['tema']): void {
  if (tema === 'auto') delete document.documentElement.dataset['tema'];
  else document.documentElement.dataset['tema'] = tema;
}

export async function impostaProfilo(profilo: Dati['profilo']): Promise<void> {
  await salva('profilo', profilo);
}

export async function impostaStagione(quale: Dati['stagione']): Promise<void> {
  await salva('stagione', quale);
}

export async function azzeraTutto(): Promise<void> {
  await archivio.azzera();
  batch(() => {
    for (const chiave of Object.keys(PREDEFINITI) as Chiave[]) {
      segnali[chiave].value = PREDEFINITI[chiave] as never;
    }
  });
}

/** Istantanea completa, per l'esportazione in un file. */
export function istantanea(): Record<string, unknown> {
  const fuori: Record<string, unknown> = { app: 'giornata', esportatoIl: new Date().toISOString() };
  for (const chiave of Object.keys(PREDEFINITI) as Chiave[]) fuori[chiave] = segnali[chiave].value;
  return fuori;
}

/** Rimette dentro un'istantanea, chiave per chiave, ignorando il resto. */
export async function ripristina(letto: Record<string, unknown>): Promise<void> {
  if (letto['app'] !== 'giornata') throw new Error('non è un file di Giornata');
  for (const chiave of Object.keys(PREDEFINITI) as Chiave[]) {
    if (letto[chiave] !== undefined) await salva(chiave, letto[chiave] as never);
  }
}
